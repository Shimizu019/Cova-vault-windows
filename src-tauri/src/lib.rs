//! Cova Vault - application shell (Milestone 1), cryptographic core
//! (Milestone 2), and persistent vault storage (Milestone 3).
//!
//! The shell boots the Tauri window, installs the logging plugin, and exposes
//! a narrow set of IPC commands for vault lifecycle operations
//! (create, unlock, lock, status, save). The full vault service lives in the
//! [`storage`] module.
//!
//! The [`crypto`] module is the versioned, self-contained cryptographic core
//! for the vault encryption format. It is deliberately independent of Tauri so
//! that it can be unit tested in isolation.

use std::path::PathBuf;

use std::sync::Mutex;
use zeroize::Zeroizing;

use tauri::Manager;
use tauri::generate_handler;

use crate::storage::VaultService;

/// The versioned cryptographic core (KDF, AEAD cipher and on-disk format).
pub mod crypto;

/// Persistent vault storage layer (create, unlock, lock, save).
pub mod storage;

#[tauri::command]
fn open_community_link(destination: &str) -> Result<(), String> {
    #[cfg(windows)]
    {
        use windows::core::w;
        use windows::Win32::UI::{Shell::ShellExecuteW, WindowsAndMessaging::SW_SHOWNORMAL};

        let url = match destination {
            "repository" => w!("https://github.com/Shimizu019/Cova-vault-windows"),
            "email" => w!("mailto:benjugarcai01@gmail.com"),
            _ => return Err("Unknown community link".into()),
        };
        // SAFETY: Only static, null-terminated destinations can reach the Windows shell.
        let result = unsafe { ShellExecuteW(None, w!("open"), url, None, None, SW_SHOWNORMAL) };
        if result.0 as isize > 32 {
            return Ok(());
        }
    }
    #[cfg(not(windows))]
    let _ = destination;
    Err("Unable to open this link".into())
}

/// Resolve the application-local vault directory.
///
/// Uses Tauri's `BaseDirectory::DataLocal` so the vault is stored in the
/// per-user application data directory on Windows
/// (`%LOCALAPPDATA%\com.covavault.windows\cova-vault\`).
fn resolve_vault_dir(app_handle: &tauri::AppHandle) -> Result<PathBuf, Box<dyn std::error::Error>> {
    let dir = app_handle
        .path()
        .resolve("cova-vault", tauri::path::BaseDirectory::LocalData)?;
    Ok(dir)
}

/// Tauri command: create a new vault with the given password.
///
/// Rejects if a vault already exists or the password is empty.
#[tauri::command]
fn create_vault(
    password: String,
    service: tauri::State<'_, Mutex<VaultService>>,
) -> Result<(), String> {
    // Best-effort zeroization: wrap the IPC-supplied password so it is wiped
    // when it goes out of scope. The password necessarily crosses the IPC
    // boundary from the WebView; it is never logged or persisted as plaintext.
    let password = Zeroizing::new(password);
    let mut service = service.lock().map_err(|e| e.to_string())?;
    service.create(&password).map_err(|e| e.to_string())
}

/// Tauri command: unlock the vault with the given password.
#[tauri::command]
fn unlock_vault(
    password: String,
    service: tauri::State<'_, Mutex<VaultService>>,
) -> Result<(), String> {
    let password = Zeroizing::new(password);
    let mut service = service.lock().map_err(|e| e.to_string())?;
    service.unlock(&password).map_err(|e| e.to_string())
}

/// Tauri command: lock the vault and release sensitive key material.
#[tauri::command]
fn lock_vault(service: tauri::State<'_, Mutex<VaultService>>) -> Result<(), String> {
    let mut service = service.lock().map_err(|e| e.to_string())?;
    service.lock().map_err(|e| e.to_string())
}

/// Tauri command: check the current vault status on disk.
#[tauri::command]
fn vault_status(service: tauri::State<'_, Mutex<VaultService>>) -> Result<String, String> {
    let service = service.lock().map_err(|e| e.to_string())?;
    let status = service.status().map_err(|e| e.to_string())?;
    Ok(format!("{status:?}"))
}

/// Tauri command: save the given payload as the new encrypted vault contents.
#[tauri::command]
fn save_vault(
    payload: String,
    service: tauri::State<'_, Mutex<VaultService>>,
) -> Result<(), String> {
    let mut service = service.lock().map_err(|e| e.to_string())?;
    service.save(payload.as_bytes()).map_err(|e| e.to_string())?;
    storage::backup::check(&mut service, true);
    Ok(())
}

/// Tauri command: check whether the vault still uses the default password.
#[tauri::command]
fn vault_password_is_default(
    service: tauri::State<'_, Mutex<VaultService>>,
) -> Result<bool, String> {
    let service = service.lock().map_err(|e| e.to_string())?;
    service.password_is_default().map_err(|e| e.to_string())
}

/// Tauri command: change the vault password (re-encrypts the payload).
#[tauri::command]
fn change_password(
    old_password: String,
    new_password: String,
    service: tauri::State<'_, Mutex<VaultService>>,
) -> Result<(), String> {
    let old_password = Zeroizing::new(old_password);
    let new_password = Zeroizing::new(new_password);
    let mut service = service.lock().map_err(|e| e.to_string())?;
    service
        .change_password(&old_password, &new_password)
        .map_err(|e| e.to_string())
}

/// Return the authenticated decrypted payload for the active session.
#[tauri::command]
fn load_vault(service: tauri::State<'_, Mutex<VaultService>>) -> Result<String, String> {
    let service = service.lock().map_err(|e| e.to_string())?;
    let payload = service.decrypted_payload().map_err(|e| e.to_string())?;
    String::from_utf8(payload.to_vec()).map_err(|e| format!("vault payload is not valid UTF-8: {e}"))
}

/// Build and run the Tauri application.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(
            tauri_plugin_log::Builder::default()
                .level(log::LevelFilter::Info)
                .build(),
        )
        .setup(|app| {
            let vault_dir = resolve_vault_dir(app.handle())?;
            // Ensure the vault directory exists.
            std::fs::create_dir_all(&vault_dir).map_err(tauri::Error::Io)?;
            app.manage(Mutex::new(VaultService::new(vault_dir)));
            Ok(())
        })
        .invoke_handler(generate_handler![
            open_community_link,
            storage::backup::choose_backup_path,
            storage::backup::manage_backups,
            create_vault,
            unlock_vault,
            lock_vault,
            vault_status,
            save_vault,
            load_vault,
            change_password,
            vault_password_is_default
        ])
        .run(tauri::generate_context!())
        .expect("error while building tauri application");
}
