# Cova Vault for Windows

[![License MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Stars](https://img.shields.io/github/stars/Shimizu019/Cova-vault-windows?style=social)](https://github.com/Shimizu019/Cova-vault-windows/stargazers)
[![Forks](https://img.shields.io/github/forks/Shimizu019/Cova-vault-windows?style=social)](https://github.com/Shimizu019/Cova-vault-windows/forks)
[![GitHub issues](https://img.shields.io/github/issues/Shimizu019/Cova-vault-windows)](https://github.com/Shimizu019/Cova-vault-windows/issues)
[![Pull requests](https://img.shields.io/github/issues-pr/Shimizu019/Cova-vault-windows)](https://github.com/Shimizu019/Cova-vault-windows/pulls)

Cova Vault keeps credentials, notes, tasks, reminders, and personal finances in one encrypted vault on your Windows computer. It uses Tauri 2, Rust, React 19, TypeScript, Vite, and Tailwind CSS.

> **Development build** — Replace any pre-filled password during setup. The default is public and may be shown on the unlock screen.

## Run the Windows app

1. On Windows 10 or 11 with WebView2, open `cova-vault.exe` or run the x64 setup program and launch Cova Vault from Start.
2. Create a vault with a unique master password, or unlock your existing vault. If a test build pre-fills a password, replace it before saving personal information.
3. Choose **Dashboard → Quick add** to create your first entry. For a date-only reminder, select a day in **Calendar** and choose **Add reminder**.
4. Choose **Lock** before leaving your computer. Keep your master password somewhere safe. The app cannot recover it.

## Features

- Create, unlock, and lock an encrypted local vault.
- Credentials with search, edit, favorite, password reveal, and clipboard actions.
- Secure notes with search, editing, and favorites.
- Calendar and Schedule share tasks and independent reminders. Select a day to preview its entries.
- Wallet income/expense transactions, balance, and tracker summaries.
- Savings goals, contributions, and progress.
- Folders, favorites, activity history, profile settings, and a local password generator.
- Dashboard metrics and global search across implemented records.

## How it works

Vault contents are a versioned JSON payload (currently version 1) encrypted by the Rust storage service with AES-256-GCM. The frontend hydrates its Zustand stores only after a successful unlock, saves changes through the Tauri IPC bridge, flushes pending writes before locking, then clears in-memory vault data.

Windows stores `vault.data` and `vault.meta.json` together in `%LOCALAPPDATA%\cova-vault\`. Copying the executable to another computer leaves your vault on the original computer. See the [cryptographic design](docs/CRYPTOGRAPHIC-DESIGN.md) for details.

The app does not use browser `localStorage`, `sessionStorage`, or IndexedDB for vault persistence.

## Build from source

### Development requirements

- Windows 10/11 with WebView2
- Node.js 20.19+ or 22.12+, npm 10+
- Rust stable with the MSVC target and Visual Studio 2022 C++ build tools
- Windows SDK

### Start the desktop development app

Run these commands in PowerShell from the repository root. The desktop command starts both Vite and the Rust backend required for vault operations.

```powershell
npm ci
npm run tauri:dev
```

### Verify the build

```powershell
npm run verify      # typecheck + lint + production build
npm run build       # frontend build only
npm run lint        # ESLint
cargo test --locked --manifest-path src-tauri/Cargo.toml
```

### Package for Windows

```powershell
npm run tauri:build -- --features tauri/custom-protocol
```

The standalone app is at `src-tauri/target/release/cova-vault.exe`. Find the versioned installer in `src-tauri/target/release/bundle/nsis/`.

## Project layout

| Directory | Contents |
| --- | --- |
| [src/pages](src/pages) | Screens for each vault feature |
| [src/components](src/components) | Shared forms, navigation, and day preview |
| [src/routes](src/routes) | Screen navigation |
| [src/store](src/store) | Application state and vault save queue |
| [src/api](src/api) | Calls from React to Tauri |
| [src-tauri/src](src-tauri/src) | Native commands, encryption, and disk storage |
| [public/brand](public/brand) | App artwork |
| [scripts](scripts) | Icon generation tools |
| [docs](docs) | Design documentation |

Local logs belong in `logs/`. Git ignores this folder, `screenshots/`, and generated build output.

## Limitations

- Encrypted export/import and backup restore are not implemented; the UI reports this instead of simulating a backup.
- The vault payload is version 1. Missing optional fields receive defaults; unknown versions are rejected with a visible unlock error.
- Full manual Tauri CRUD and restart-persistence smoke testing remains necessary before release.

## License

MIT. See [LICENSE](LICENSE).
