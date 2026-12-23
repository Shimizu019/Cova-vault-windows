use super::*;
use chrono::{DateTime, Days, Months, Utc};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::io::{Read, Write};
use std::sync::Mutex;

type Result<T> = std::result::Result<T, String>;
type Service<'a> = tauri::State<'a, Mutex<VaultService>>;
const MAGIC: &[u8] = b"COVA-BACKUP-1\n";
const LIMIT: u64 = 256 * 1024 * 1024;
const INVALID: &str = "Invalid backup, damaged file or incorrect backup password.";
const IO: &str = "Could not access backup storage. Check the folder, permissions and free space.";

#[derive(Clone, Copy, Serialize, Deserialize, PartialEq)]
pub enum Frequency {
    Daily,
    Weekly,
    Monthly,
}

#[derive(Clone, Serialize, Deserialize)]
pub struct Policy {
    pub enabled: bool,
    pub frequency: Frequency,
    pub activity: bool,
    pub directory: PathBuf,
    pub keep: usize,
}

#[derive(Clone, Serialize, Deserialize)]
struct Receipt {
    name: String,
    kind: String,
    time: i64,
    size: u64,
    digest: String,
}

#[derive(Serialize, Deserialize)]
struct State {
    policy: Policy,
    receipts: Vec<Receipt>,
}

#[derive(Serialize)]
pub struct Status {
    policy: Policy,
    recent: Vec<Receipt>,
    count: usize,
    bytes: u64,
    last: Option<i64>,
    next: Option<i64>,
    warning: Option<String>,
}

fn due(time: i64, frequency: Frequency) -> Option<i64> {
    let date = DateTime::<Utc>::from_timestamp_millis(time)?;
    let next = match frequency {
        Frequency::Daily => date.checked_add_days(Days::new(1)),
        Frequency::Weekly => date.checked_add_days(Days::new(7)),
        Frequency::Monthly => date.checked_add_months(Months::new(1)),
    };
    next.map(|d| d.timestamp_millis())
}

fn digest(bytes: &[u8]) -> String {
    crate::crypto::format::hex_encode(&Sha256::digest(bytes))
}

fn read_file(path: &Path) -> Result<Vec<u8>> {
    let file = fs::File::open(path).map_err(|_| IO)?;
    if !file.metadata().map_err(|_| IO)?.is_file() {
        return Err(INVALID.into());
    }
    let mut bytes = Vec::new();
    file.take(LIMIT + 1)
        .read_to_end(&mut bytes)
        .map_err(|_| IO)?;
    if bytes.len() as u64 > LIMIT {
        return Err("Backup exceeds the 256 MB limit.".into());
    }
    Ok(bytes)
}

fn decrypt(bytes: &[u8], password: &str) -> Result<Zeroizing<Vec<u8>>> {
    let body = bytes.strip_prefix(MAGIC).ok_or(INVALID)?;
    let len = u32::from_le_bytes(
        body.get(..4)
            .ok_or(INVALID)?
            .try_into()
            .map_err(|_| INVALID)?,
    ) as usize;
    if len > 65536 {
        return Err(INVALID.into());
    }
    let metadata = body.get(4..4 + len).ok_or(INVALID)?;
    let meta: VaultMeta = serde_json::from_slice(metadata).map_err(|_| INVALID)?;
    meta.validate().map_err(|_| INVALID)?;
    meta.kdf_params.validate().map_err(|_| INVALID)?;
    let envelope = Envelope::parse(&body[4 + len..]).map_err(|_| INVALID)?;
    let salt = meta.salt_bytes().map_err(|_| INVALID)?;
    let keys = kdf::derive_keys(password, &salt, &meta.kdf_params).map_err(|_| INVALID)?;
    let payload =
        Zeroizing::new(cipher::open(&keys.encryption, &envelope, metadata).map_err(|_| INVALID)?);
    if !payload.is_empty() {
        let data: serde_json::Value = serde_json::from_slice(&payload).map_err(|_| INVALID)?;
        if data["version"] != 1
            || !data["settings"]["user"].is_object()
            || !["credentials", "notes", "tasks", "folders", "activity"]
                .iter()
                .all(|k| data[*k].is_array())
            || !data["wallet"]["transactions"].is_array()
            || !data["savings"]["goals"].is_array()
            || !data["savings"]["entries"].is_array()
        {
            return Err("Unsupported vault records. Your vault has not changed.".into());
        }
    }
    Ok(payload)
}

impl State {
    fn load(v: &VaultService) -> Result<Self> {
        v.decrypted_payload()
            .map_err(|_| "Unlock the vault first.")?;
        let path = v.vault_dir.join("backups.json");
        if !path.try_exists().map_err(|_| IO)? {
            return Ok(Self {
                policy: Policy {
                    enabled: false,
                    frequency: Frequency::Daily,
                    activity: false,
                    directory: v.vault_dir.join("Backups"),
                    keep: 30,
                },
                receipts: vec![],
            });
        }
        let state: Self = serde_json::from_slice(&fs::read(path).map_err(|_| IO)?)
            .map_err(|_| "Cannot read backup settings.")?;
        state.policy.validate()?;
        Ok(state)
    }

    fn persist(&self, v: &VaultService) -> Result<()> {
        let bytes = serde_json::to_vec(self).map_err(|_| IO)?;
        crash_safe_replace(
            &v.vault_dir.join("backups.json"),
            &v.vault_dir.join("backups.json.tmp"),
            &bytes,
        )
        .map_err(|_| IO.into())
    }

    fn path(&self, r: &Receipt) -> Option<PathBuf> {
        let name = &r.name;
        if !name.starts_with("cova_")
            || !name.ends_with(".cova")
            || !name
                .bytes()
                .all(|b| b.is_ascii_alphanumeric() || b"._".contains(&b))
        {
            return None;
        }
        Some(self.policy.directory.join(name))
    }

    fn existing(&self, r: &Receipt) -> bool {
        self.path(r)
            .and_then(|p| p.symlink_metadata().ok())
            .is_some_and(|m| m.is_file() && m.len() == r.size)
    }

    fn last(&self) -> Option<i64> {
        self.receipts
            .iter()
            .find(|r| r.automatic() && self.existing(r))
            .map(|r| r.time)
    }

    fn status(self, warning: Option<String>) -> Status {
        let last = self.last();
        let next = if self.policy.enabled {
            last.and_then(|t| due(t, self.policy.frequency))
        } else {
            None
        };
        let files: Vec<_> = self
            .receipts
            .iter()
            .filter(|r| self.existing(r))
            .cloned()
            .collect();
        Status {
            policy: self.policy,
            count: files.len(),
            bytes: files.iter().map(|r| r.size).sum(),
            recent: files.into_iter().take(4).collect(),
            last,
            next,
            warning,
        }
    }

    fn write(&mut self, v: &VaultService, kind: &str) -> Result<()> {
        let session = v.session.as_ref().ok_or("Unlock the vault first.")?;
        let metadata = serde_json::to_vec_pretty(&session.vault_meta).map_err(|_| IO)?;
        let envelope = cipher::seal(
            &session.encryption_key,
            &metadata,
            &session.decrypted_payload,
        )
        .map_err(|_| "Could not encrypt backup.")?;
        let mut bytes = MAGIC.to_vec();
        bytes.extend_from_slice(&(metadata.len() as u32).to_le_bytes());
        bytes.extend_from_slice(&metadata);
        bytes.extend_from_slice(&envelope.to_bytes());
        if bytes.len() as u64 > LIMIT {
            return Err("Backup exceeds the 256 MB limit.".into());
        }
        let now = Utc::now();
        let nonce = getrandom::u64().map_err(|_| IO)?;
        let name = format!(
            "cova_{}_{}_{nonce:016x}.cova",
            kind,
            now.format("%Y%m%d_%H%M%S")
        );
        let path = self.policy.directory.join(&name);
        fs::create_dir_all(&self.policy.directory).map_err(|_| IO)?;
        let mut file = fs::File::create_new(&path).map_err(|_| IO)?;
        let result = file.write_all(&bytes).and_then(|_| file.sync_all());
        drop(file);
        if result.is_err() || read_file(&path).as_deref() != Ok(bytes.as_slice()) {
            let _ = fs::remove_file(&path);
            return Err(IO.into());
        }
        self.receipts.insert(
            0,
            Receipt {
                name,
                kind: kind.into(),
                time: now.timestamp_millis(),
                size: bytes.len() as u64,
                digest: digest(&bytes),
            },
        );
        self.persist(v)?;
        if self.receipts[0].automatic() {
            let mut removed = vec![];
            for r in self
                .receipts
                .iter()
                .filter(|r| r.automatic() && self.existing(r))
                .skip(self.policy.keep)
            {
                let path = self.path(r).ok_or(IO)?;
                if digest(&read_file(&path)?) == r.digest {
                    fs::remove_file(path)
                        .map_err(|_| "Backup saved, but old copies could not be pruned.")?;
                    removed.push(r.name.clone());
                }
            }
            if !removed.is_empty() {
                self.receipts.retain(|r| !removed.contains(&r.name));
                self.persist(v)?;
            }
        }
        Ok(())
    }

    fn automatic(&mut self, v: &VaultService, activity: bool) -> Result<()> {
        if !self.policy.enabled {
            return Ok(());
        }
        let scheduled = self
            .last()
            .and_then(|t| due(t, self.policy.frequency))
            .is_none_or(|t| t <= Utc::now().timestamp_millis());
        if scheduled {
            self.write(v, "scheduled")?
        } else if activity && self.policy.activity {
            self.write(v, "activity")?
        }
        Ok(())
    }
}

impl Receipt {
    fn automatic(&self) -> bool {
        matches!(self.kind.as_str(), "scheduled" | "activity")
    }
}

impl Policy {
    fn validate(&self) -> Result<()> {
        if !(1..=365).contains(&self.keep) || !self.directory.is_absolute() {
            return Err("Choose a folder and keep between 1 and 365 automatic backups.".into());
        }
        Ok(())
    }
}

#[cfg(windows)]
fn pick(folder: bool) -> Result<Option<PathBuf>> {
    use windows::Win32::{System::Com::*, UI::Shell::*};
    use windows::core::w;
    // The dialog runs on a dedicated STA. Shell-allocated paths must be freed
    // with CoTaskMemFree before tearing down the apartment.
    unsafe fn show(folder: bool) -> windows::core::Result<PathBuf> {
        unsafe {
            let dlg: IFileOpenDialog =
                CoCreateInstance(&FileOpenDialog, None, CLSCTX_INPROC_SERVER)?;
            let flags = dlg.GetOptions()? | FOS_FORCEFILESYSTEM | FOS_DONTADDTORECENT;
            if folder {
                dlg.SetOptions(flags | FOS_PICKFOLDERS)?;
            } else {
                dlg.SetOptions(flags | FOS_FILEMUSTEXIST)?;
                dlg.SetFileTypes(&[Common::COMDLG_FILTERSPEC {
                    pszName: w!("Cova backup"),
                    pszSpec: w!("*.cova"),
                }])?;
            }
            dlg.Show(None)?;
            let path = dlg.GetResult()?.GetDisplayName(SIGDN_FILESYSPATH)?;
            let owned = path.to_string();
            CoTaskMemFree(Some(path.0.cast()));
            Ok(PathBuf::from(owned?))
        }
    }
    // SAFETY: this worker initializes COM before using any Shell objects.
    unsafe {
        CoInitializeEx(None, COINIT_APARTMENTTHREADED)
            .ok()
            .map_err(|_| "Cannot initialize the Windows picker.")?;
        let result = show(folder);
        CoUninitialize();
        match result {
            Ok(path) => Ok(Some(path)),
            Err(e) if e.code().0 as u32 == 0x800704c7 => Ok(None),
            Err(_) => Err("Could not open the Windows picker.".into()),
        }
    }
}
#[cfg(not(windows))]
fn pick(_: bool) -> Result<Option<PathBuf>> {
    Err("Requires Windows.".into())
}

#[derive(Default, Debug)]
pub(super) struct Runtime {
    folder: Option<PathBuf>,
    file: Option<PathBuf>,
    warning: Option<String>,
    retry_activity: bool,
}

pub(crate) fn check(v: &mut VaultService, activity: bool) {
    let pending = activity || v.backup.retry_activity;
    let result = State::load(v).and_then(|mut state| {
        let previous = state.receipts.first().map(|r| r.name.clone());
        let outcome = state.automatic(v, pending);
        // A retention failure after writing a copy must not create another
        // copy on every timer tick.
        v.backup.retry_activity = pending
            && outcome.is_err()
            && state.receipts.first().map(|r| &r.name) == previous.as_ref();
        outcome
    });
    v.backup.warning = result.err();
}

fn verify(v: &VaultService, password: &str) -> Result<()> {
    let m = &v.session.as_ref().ok_or("Unlock first.")?.vault_meta;
    let salt = m.salt_bytes().map_err(|_| INVALID)?;
    let verifier = m.password_verifier_bytes().map_err(|_| INVALID)?;
    if !kdf::verify_password(password, &salt, &m.kdf_params, &verifier).map_err(|_| INVALID)? {
        return Err("Incorrect current master password.".into());
    }
    Ok(())
}

fn restore(v: &mut VaultService, state: &mut State, bytes: &[u8], password: &str) -> Result<()> {
    let payload = decrypt(bytes, password)?;
    state.write(v, "recovery")?;
    v.save(&payload)
        .map_err(|_| "Restore failed. The recovery copy was kept.")?;
    // Disallow stale renderer writes until the new records have been reloaded.
    v.lock().map_err(|_| "Could not lock the vault.".into())
}

#[tauri::command]
pub async fn choose_backup_path(service: Service<'_>, folder: bool) -> Result<Option<String>> {
    let session_id = service
        .lock()
        .map_err(|_| IO)?
        .session
        .as_ref()
        .ok_or("Vault locked.")?
        .vault_meta
        .salt_bytes()
        .map_err(|_| INVALID)?;
    let selected = tauri::async_runtime::spawn_blocking(move || pick(folder))
        .await
        .map_err(|_| IO)??;
    let mut v = service.lock().map_err(|_| IO)?;
    if v.session
        .as_ref()
        .ok_or("Vault locked.")?
        .vault_meta
        .salt_bytes()
        .map_err(|_| INVALID)?
        != session_id
    {
        return Err("Vault changed. Choose again.".into());
    }
    let label = selected.as_ref().map(|p| p.to_string_lossy().into_owned());
    if folder {
        v.backup.folder = selected
    } else {
        v.backup.file = selected
    }
    Ok(label)
}

#[derive(Deserialize)]
#[serde(tag = "action", rename_all = "camelCase")]
pub enum Action {
    Status,
    Tick,
    Configure { policy: Policy },
    Open,
    Manual { password: String },
    Restore { password: String, archive: String },
}

#[tauri::command]
pub async fn manage_backups(service: Service<'_>, request: Action) -> Result<Option<Status>> {
    let mut v = service.lock().map_err(|_| IO)?;
    if matches!(request, Action::Tick) {
        if v.session.is_some() {
            check(&mut v, false);
            if let Some(warning) = &v.backup.warning {
                return Err(warning.clone());
            }
        }
        return Ok(None);
    }
    let mut state = State::load(&v)?;
    match request {
        Action::Status | Action::Tick => {}
        Action::Open => {
            fs::create_dir_all(&state.policy.directory).map_err(|_| IO)?;
            #[cfg(windows)]
            std::process::Command::new(
                std::path::PathBuf::from(std::env::var_os("SystemRoot").ok_or(IO)?)
                    .join("explorer.exe"),
            )
            .arg(&state.policy.directory)
            .spawn()
            .map_err(|_| IO)?;
        }
        Action::Configure { policy } => {
            policy.validate()?;
            if policy.directory != state.policy.directory {
                if v.backup.folder.as_ref() != Some(&policy.directory) {
                    return Err("Select the folder using Browse.".into());
                }
                state.receipts.clear();
            }
            fs::create_dir_all(&policy.directory).map_err(|_| IO)?;
            state.policy = policy;
            state.persist(&v)?;
            check(&mut v, false);
            state = State::load(&v)?;
        }
        Action::Manual { password } => {
            verify(&v, &Zeroizing::new(password))?;
            state.write(&v, "manual")?;
        }
        Action::Restore { password, archive } => {
            let archive = Zeroizing::new(archive);
            verify(&v, &Zeroizing::new(password))?;
            let path = v
                .backup
                .file
                .as_ref()
                .ok_or("Choose a backup file first.")?;
            let bytes = read_file(path)?;
            restore(&mut v, &mut state, &bytes, &archive)?;
            return Ok(None);
        }
    }
    Ok(Some(state.status(v.backup.warning.clone())))
}

#[cfg(test)]
mod tests {
    use super::*;
    const DATA:&[u8]=br#"{"version":1,"settings":{"user":{"displayName":"private marker"}},"credentials":[],"notes":[],"tasks":[],"folders":[],"activity":[],"wallet":{"transactions":[]},"savings":{"goals":[],"entries":[]}}"#;
    #[test]
    fn unavailable_folder_retries_and_clears_warning() {
        let dir = std::env::temp_dir().join(format!("cova-retry-{}", getrandom::u64().unwrap()));
        let mut v = VaultService::new(dir.clone());
        v.create("temporary vault").unwrap();
        v.unlock("temporary vault").unwrap();
        let mut state = State::load(&v).unwrap();
        state.policy.enabled = true;
        state.policy.activity = true;
        state.persist(&v).unwrap();
        let folder = state.policy.directory;
        fs::write(&folder, b"blocked").unwrap();
        check(&mut v, false);
        assert!(v.backup.warning.is_some());
        fs::remove_file(&folder).unwrap();
        check(&mut v, false);
        assert!(v.backup.warning.is_none());
        assert_eq!(State::load(&v).unwrap().receipts.len(), 1);
        let moved = dir.join("offline");
        fs::rename(&folder, &moved).unwrap();
        fs::write(&folder, b"blocked").unwrap();
        check(&mut v, true);
        assert!(v.backup.retry_activity);
        fs::remove_file(&folder).unwrap();
        fs::rename(moved, folder).unwrap();
        check(&mut v, false);
        check(&mut v, false);
        assert!(!v.backup.retry_activity && v.backup.warning.is_none());
        let receipts = State::load(&v).unwrap().receipts;
        assert_eq!(receipts.len(), 2);
        assert_eq!(receipts[0].kind, "activity");
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn backup_lifecycle() {
        let dir = std::env::temp_dir().join(format!("cova-backup-{}", getrandom::u64().unwrap()));
        let mut v = VaultService::new(dir.clone());
        assert!(State::load(&v).is_err());
        v.create("first test phrase").unwrap();
        v.unlock("first test phrase").unwrap();
        v.save(DATA).unwrap();
        let mut s = State::load(&v).unwrap();
        s.automatic(&v, true).unwrap();
        assert!(s.receipts.is_empty());
        s.write(&v, "manual").unwrap();
        let manual = s.path(&s.receipts[0]).unwrap();
        let bytes = read_file(&manual).unwrap();
        assert!(!String::from_utf8_lossy(&bytes).contains("private marker"));
        assert!(decrypt(&bytes, "wrong").is_err());
        assert!(decrypt(&bytes[..16], "first test phrase").is_err());
        let mut broken = bytes.clone();
        *broken.last_mut().unwrap() ^= 1;
        assert!(restore(&mut v, &mut s, &broken, "first test phrase").is_err());
        assert_eq!(v.decrypted_payload().unwrap(), DATA);
        s.policy.enabled = true;
        s.policy.keep = 1;
        s.automatic(&v, false).unwrap();
        let old = s.path(&s.receipts[0]).unwrap();
        s.automatic(&v, false).unwrap();
        assert_eq!(s.receipts.len(), 2);
        s.policy.activity = true;
        s.automatic(&v, true).unwrap();
        assert!(!old.exists() && manual.exists());
        let mut s = State::load(&v).unwrap();
        assert_eq!(s.receipts.len(), 2);
        v.change_password("first test phrase", "second test phrase")
            .unwrap();
        v.save(b"").unwrap();
        let destination = s.policy.directory.clone();
        s.policy.directory = manual;
        assert!(restore(&mut v, &mut s, &bytes, "first test phrase").is_err());
        assert!(v.decrypted_payload().unwrap().is_empty());
        s.policy.directory = destination;
        restore(&mut v, &mut s, &bytes, "first test phrase").unwrap();
        assert!(v.decrypted_payload().is_err());
        let mut reopened = VaultService::new(dir.clone());
        reopened.unlock("second test phrase").unwrap();
        assert_eq!(reopened.decrypted_payload().unwrap(), DATA);
        let recovery = read_file(&s.path(&s.receipts[0]).unwrap()).unwrap();
        assert!(decrypt(&recovery, "second test phrase").unwrap().is_empty());
        fs::remove_dir_all(dir).unwrap();
    }
}
