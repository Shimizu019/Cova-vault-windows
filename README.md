# Cova Vault for Windows

Cova Vault for Windows is a local-first desktop vault built with Tauri 2, React 19, TypeScript, Vite, Tailwind CSS, and Rust. It stores encrypted vault files in the Windows user-local application data directory.

## Current features

- Create, unlock, and lock an encrypted local vault.
- Credentials with search, edit, favorite, password reveal, and clipboard actions.
- Secure notes with search, editing, and favorites.
- Tasks with status, completion, and optional due dates for Calendar and Schedule views.
- Wallet income and expense transactions, balance, and tracker summaries.
- Savings goals, contributions, and progress.
- Folders, favorites, activity history, profile settings, and a local password generator.
- Dashboard metrics and global search across implemented records.

Vault data uses a versioned JSON payload (currently version 1) encrypted by the Rust storage service. The frontend hydrates Zustand stores only after a successful unlock, saves changes through the Tauri IPC bridge, flushes pending writes before locking, then clears in-memory vault data.

## Requirements

- Windows 10/11 with WebView2
- Node.js 20.19+ or 22.12+, npm 10+
- Rust stable with the MSVC target and Visual Studio 2022 C++ build tools
- Windows SDK

## Development and checks

```powershell
npm install
npm run tauri:dev
```

Useful checks:

```powershell
npm run typecheck
npm run build
npm run lint
cargo check --manifest-path src-tauri/Cargo.toml
```

Build the NSIS installer with `npm run tauri:build`.

Expected installer path: `src-tauri/target/release/bundle/nsis/Cova Vault_0.1.0_x64-setup.exe`.

## Storage and security

Vault data is kept under `%LOCALAPPDATA%\com.covavault.windows\cova-vault\`. The master password is sent to the Rust backend for key derivation and is not saved by the frontend. Vault contents are encrypted with AES-256-GCM; key derivation and storage format details are documented in [docs/CRYPTOGRAPHIC-DESIGN.md](docs/CRYPTOGRAPHIC-DESIGN.md).

The app does not use browser localStorage, sessionStorage, or IndexedDB for vault persistence. It has no cloud sync or telemetry. Password generation is local. Clipboard actions copy only when requested by the user.

## Limitations

- Encrypted export/import and backup restore are not implemented. The UI reports this instead of simulating a successful backup.
- Calendar and Schedule use task due dates; they are not full calendar editors.
- The vault payload is currently version 1. Missing optional fields receive defaults; unknown versions are rejected with a visible unlock error.
- Full manual Tauri CRUD and restart-persistence smoke testing remains necessary before release.

## License

MIT. See [LICENSE](LICENSE).
