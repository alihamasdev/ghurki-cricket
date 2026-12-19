# Desktop Release & Versioning Guide

This guide covers how to test, version, and publish desktop releases (macOS and Windows) for **Ghurki Cricket** via GitHub Actions and Electrobun's built-in OTA auto-updater.

---

## Quickstart: How to Create a New Release

`apps/desktop/package.json` is the **single source of truth** for the desktop version.

### Option A: Publish via Git Tag (Recommended)

1. Bump `"version"` in `apps/desktop/package.json` following SemVer (`MAJOR.MINOR.PATCH`, e.g. `0.1.0` → `0.1.1`):
   ```json
   {
   	"name": "desktop",
   	"version": "0.1.0"
   }
   ```
2. Commit your changes and push to `main`:
   ```bash
    git push origin main
   ```
3. Create and push the matching `v*` tag:
   ```bash
    git tag v0.1.1
    git push origin v0.1.1
   ```
4. GitHub Actions automatically validates the version, builds macOS (`arm64`) and Windows (`x64`) in parallel, and publishes the `v0.1.1` GitHub Release.

### Option B: Dry-Run Test Build (No Release, No Version Bump Needed)

Use this whenever you want to test your latest `main` changes on macOS and Windows **without** publishing a public release or burning a version number:

1. Push your latest code to `main` (you do not need to bump `apps/desktop/package.json`).
2. Go to **GitHub → Actions → Release Desktop App → Run workflow**.
3. Keep **Use workflow from** set to `main` and leave `publish_release` **unchecked**.
4. When the run finishes, download the built macOS and Windows archives from the **Artifacts** section at the bottom of the workflow run summary.

---

## How `.github/workflows/release-desktop.yml` Works

The workflow is split into three sequential stages:

```text
validate-version (ubuntu-latest)
        │
        ▼
build-desktop (parallel matrix)
  ├── macos-latest   → ghurki-cricket-macos-arm64.dmg + macOS OTA files
  └── windows-latest → ghurki-cricket-windows-x64.zip + Windows OTA files
        │
        ▼  (only on v* tag push OR publish_release == true)
publish-release (ubuntu-latest)
  └── Publishes GitHub Release titled "vX.Y.Z" with all assets
```

### 1. `validate-version` Job

Runs first (~5 seconds on `ubuntu-latest`) before spinning up macOS/Windows runners.

- Reads `"version"` from `apps/desktop/package.json` and outputs `version` (`0.1.1`) and `tag` (`v0.1.1`).
- Enforces the intentional safety checks below so mistakes fail fast and never corrupt OTA updates.

### 2. `build-desktop` Job (Matrix: `macos-arm64` & `windows-x64`)

Runs on `macos-latest` and `windows-latest` in parallel:

1. **Xcode selection (macOS only):** Points `xcode-select` to the newest installed `/Applications/Xcode*.app` so `actool` can compile `apps/desktop/assets/AppIcon.icon`.
2. **Bun & dependencies:** Installs latest Bun (`oven-sh/setup-bun@v2`) and runs `bun install`.
3. **Environment variable check:** Verifies `VITE_SERVER_URL`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_KEY` are present (read from GitHub Repository Variables or Secrets).
4. **Build:** Runs `bunx turbo run build -F desktop`, which builds `web#build:desktop` (`apps/web/dist/desktop`) and then `electrobun build --env=stable`.
   - On macOS, Electrobun's `postPackage` hook (`apps/desktop/scripts/customize-dmg.ts`) generates a styled HFS+ DMG headlessly using `apps/desktop/scripts/ds-store.ts` (zero Finder / AppleScript required).
   - On Windows, Electrobun compiles `apps/desktop/assets/icon.ico` into the Windows setup archive.
5. **Rename user-facing installers:** Renames the two installer artifacts to clean lowercase filenames while leaving all `stable-`* OTA files untouched.
6. **Upload artifacts:** Uploads `apps/desktop/artifacts/`* to the workflow run so both dry-runs and releases have downloadable files.

### 3. `publish-release` Job

Only executes when triggered by a `v*` tag push **or** when `publish_release` is checked on a manual run:

- Downloads both platform artifact bundles into `release-assets/`.
- Publishes the GitHub Release via `softprops/action-gh-release@v3` with title `vX.Y.Z` and auto-generated release notes.

---

## Intentional Failure Guards (When & Why the Workflow Fails)

The workflow is designed to **fail intentionally** in these situations to protect users and prevent broken OTA updates:

| Condition                                                                                                            | Where It Fails            | Why It Exists                                                                                                                                                                             |
| :------------------------------------------------------------------------------------------------------------------- | :------------------------ | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `"version"` in `apps/desktop/package.json` is not `MAJOR.MINOR.PATCH` (e.g. `1.0`, `v0.1.0`, empty)                  | `validate-version`        | Ensures valid SemVer for Electrobun and Git tags.                                                                                                                                         |
| Pushed Git tag does not match `v<package.json version>` (e.g. pushed `v0.2.0` while `package.json` is still `0.1.0`) | `validate-version`        | Prevents shipping binaries that report the wrong version internally.                                                                                                                      |
| A GitHub Release for `v<version>` already exists _(publishing only)_                                                 | `validate-version`        | Prevents overwriting an existing release and breaking checksums.                                                                                                                          |
| New version is `<=` the latest published GitHub Release _(publishing only)_                                          | `validate-version`        | **Critical OTA protection:** Electrobun checks `/releases/latest/download/stable-...-update.json` by build hash; publishing an older version as `Latest` would downgrade installed users. |
| Missing `VITE_SERVER_URL`, `VITE_SUPABASE_URL`, or `VITE_SUPABASE_KEY` in GitHub Actions Secrets/Variables           | `build-desktop`           | Prevents shipping a broken desktop build with missing API/Supabase config.                                                                                                                |
| Windows icon exceeds `256×256` (`PngTooLarge`)                                                                       | `build-desktop` (Windows) | Windows `.ico` entries have a hard 256px max; always use `apps/desktop/assets/icon.ico`.                                                                                                  |

> [!NOTE]
> On a dry-run (`publish_release` unchecked), the duplicate-release and strictly-greater-SemVer checks are skipped so you can test builds repeatedly without bumping `package.json`.

---

## Release Assets & OTA Auto-Updates

Every published GitHub Release contains **8 build assets** (plus GitHub's 2 automatic source archives):

### User-Facing Installers (2 files)

Users only ever download **one** of these once to install the app:

- `ghurki-cricket-macos-arm64.dmg` — macOS Apple Silicon drag-to-Applications installer.
- `ghurki-cricket-windows-x64.zip` — Windows 64-bit setup archive.

### Electrobun OTA Updater Files (6 files — **Do Not Rename**)

These are never downloaded manually by users. Installed desktop apps fetch them automatically from `release.baseUrl` (`https://github.com/alihamasdev/ghurki-cricket/releases/latest/download`):

- `stable-macos-arm64-update.json` / `stable-win-x64-update.json` — Version & build hash manifest checked 1.5s after launch (or via **Ghurki Cricket → Check for Updates...**).
- `stable-macos-arm64-GhurkiCricket.app.tar.zst` / `stable-win-x64-GhurkiCricket.tar.zst` — Compressed app bundle downloaded in the background when the user clicks **Download update**.
- `stable-macos-arm64-checksum.json` / `stable-win-x64-checksum.json` — SHA-256 verification and baseline metadata for generating delta `.patch` files on subsequent releases.

---

## Required GitHub & Turborepo Configuration

1. **GitHub Actions Secrets** (_Settings → Secrets and variables → Actions_):
   - `VITE_SERVER_URL`
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_KEY`
2. **Turborepo Env Passthrough (**`turbo.json`**):**
   - `VITE_SERVER_URL`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_KEY` must remain listed in `tasks["web#build:desktop"].env` (and `tasks.build.env`) so Turborepo does not strip them during CI builds where no local `.env` file exists.

---

## Notes for AI Agents

- **Never rename** `stable-`* **artifacts** in `.github/workflows/release-desktop.yml`; Electrobun's native updater hardcodes those flat filenames.
- **Never re-introduce AppleScript / Finder** into `apps/desktop/scripts/customize-dmg.ts`; it breaks in headless GitHub Actions and triggers macOS Automation permission failures in IDE terminals. Keep `.DS_Store` generation pure TypeScript in `apps/desktop/scripts/ds-store.ts`.
- **Keep** `"version"` **only in** `apps/desktop/package.json` (`apps/desktop/electrobun.config.ts` imports it directly). Do not add `"version"` back to internal workspace packages.
