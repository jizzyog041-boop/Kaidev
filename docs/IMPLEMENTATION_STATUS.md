# SynTax Code — implementation status (icon + marketplace UI package)

## Implemented in source

- [x] Android Studio Kotlin project and package `com.syntaxcode.ide`.
- [x] Compose-hosted WebView app shell.
- [x] Supplied neon artwork as launcher icon (legacy densities + Android adaptive icon).
- [x] Responsive VS Code-inspired desktop/mobile IDE layout.
- [x] Empty first-launch workspace.
- [x] App-private project storage and file/folder CRUD.
- [x] Editor tabs and Monaco CDN loader with plain-text fallback.
- [x] Extensions catalogue UI (28 catalogue records), search, category filter, Marketplace/Installed tabs, local installed/enabled state and uninstall flow.
- [x] Chaquopy Python 3.13 script runner and dotenv-subset loading.
- [x] App-UID sandbox shell command runner, stop process, and `python file.py` routing.
- [x] GitHub Actions workflow configured for debug and unsigned release APK artifacts.

## Not implemented or not verified

- [ ] Node.js runtime / npm.
- [ ] Full interactive PTY, persistent terminal sessions and multiple terminal tabs.
- [ ] Dynamic pip package installation.
- [ ] Real extension package download/activation, VSIX support, extension API or secure extension host. The current Extensions screen is a catalogue/state preview only.
- [ ] Android Storage Access Framework external workspace support, import/export and backup/restore.
- [ ] Git/GitHub integration, full-text search, LSP, debugger, breakpoints and external RPC/activity providers.
- [ ] Signed release APK (requires user-managed signing secrets).
- [ ] Android Gradle build, actual APK install, and real-device verification in this environment.

## Checks performed while packaging

- JavaScript syntax check: see `scripts/check-source.sh`.
- Python runner smoke test: verifies `.env` values, stdout and exception capture on the host Python interpreter.
- AndroidManifest/resource XML parse.
- Launcher image density dimensions and adaptive icon resource presence.

No APK has been generated or installed by this packaging step. GitHub Actions must run successfully before an APK build can be called verified.
