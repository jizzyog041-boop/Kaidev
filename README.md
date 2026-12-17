# SynTax Code

**Code. Create. Execute. Anywhere.**

SynTax Code is an Android-first IDE foundation with a VS Code-inspired responsive interface and a desktop browser preview. This repository is a working early-stage source project, not a claim that every feature from the product roadmap is finished.

## Included in this repository

- Android Studio project using Kotlin, Jetpack Compose, and WebView.
- Supplied SynTax Code neon artwork configured as the Android launcher icon (legacy and adaptive icon resources).
- Responsive VS Code-inspired layout for desktop and mobile.
- Empty first-launch workspace (no sample source files are created).
- App-private workspace and project switching.
- File/folder create, read, edit, save, rename, delete, and nested paths.
- Editor tabs, Monaco Editor loader, and textarea fallback.
- Extension Marketplace catalogue UI with Marketplace/Installed views, search, categories, local install/enable/disable/uninstall state. The current catalogue is a **preview catalogue**: it does not download or run VS Code `.vsix` packages, and it is not a full VS Code extension host.
- Embedded Python 3.13 interpreter through Chaquopy 17.2.
- Python `.env` parsing for comments, quoted values, empty values and `export KEY=value`.
- Android app-sandbox shell commands running under the app's normal UID (not root).
- `python file.py` routes to the embedded Python runner.
- GitHub Actions workflow for debug APK and unsigned release APK artifacts.

## Important feature limits

The following are **not complete** in this version and must not be represented as working features: 

- **Node.js runtime and npm are not integrated.** The JavaScript Run action reports that limitation rather than pretending to execute JS.
- The terminal is a one-command Android app-sandbox shell runner, not a full Linux/Termux shell or interactive PTY. Persistent multiple sessions, terminal tabs, npm and pip CLI support are not included.
- Python package availability depends on Android-compatible wheels. Dynamic pip package installation from inside the app is not enabled.
- The Extensions view stores a local preview installation state. It does not install real extensions, download packages, activate extension code, or guarantee VS Code Marketplace compatibility.
- Monaco is loaded from a pinned jsDelivr URL and therefore requires internet access for the full editor. A basic text editor fallback is used if Monaco cannot load. For a hardened production release, vendor and audit Monaco locally before adding further WebView JavaScript bridge capabilities.
- Workspace files are currently stored in the app-private directory. Android Storage Access Framework folder grants, direct external-workspace editing, project ZIP import/export, and backup/restore are not yet implemented. Uninstalling the app may remove its private workspace.
- Desktop browser mode is a UI preview with browser-local storage. It does not provide native filesystem or process execution.
- Full-text search, Git/GitHub, a real debugger, language-server integration, external activity/RPC providers, and full extension APIs are not implemented.

## Requirements

- Android Studio with Android SDK Platform 36 and Build Tools 36.0.0.
- JDK 17.
- Python 3.13 on the build machine (Chaquopy requires the build Python major/minor to match the embedded Python version).
- Internet access for Gradle/dependency downloads and the Monaco CDN.
- Android API 24 or newer. Current ABI filters: `arm64-v8a` and `x86_64`.

Chaquopy 17.2 supports Android Gradle Plugin 7.3–9.5 and Android API 24+, and supports the configured Python 3.13 runtime. See the official [Chaquopy version summary](https://chaquo.com/chaquopy/doc/current/versions.html), [Android setup guide](https://chaquo.com/chaquopy/doc/current/android.html), and [change log](https://chaquo.com/chaquopy/doc/current/changelog.html).

## Open in Android Studio

1. Download and extract this repository ZIP.
2. Open the extracted `SynTax-Code` folder in Android Studio.
3. Let Gradle sync complete. Install Android SDK Platform 36 and Build Tools 36.0.0 if Android Studio asks.
4. Make Python 3.13 available on the build machine.
5. Connect an Android API 24+ device with USB debugging enabled, or start an emulator.
6. Select the `app` run configuration and press **Run**.

Build from a terminal at the repository root:

```bash
./gradlew :app:assembleDebug
./gradlew :app:assembleRelease
```

The included `gradlew` bootstrap script downloads Gradle 8.13 on first use. Build outputs are:

```text
app/build/outputs/apk/debug/app-debug.apk
app/build/outputs/apk/release/app-release-unsigned.apk
```

The debug build has application ID `com.syntaxcode.ide.debug`; the release build uses `com.syntaxcode.ide`. The release APK produced by this workflow is **unsigned**. No keystore or signing password is included.

## Upload to GitHub and build APKs

1. Create a new empty GitHub repository named `SynTax-Code`.
2. Extract this project ZIP on your Chromebook or PC.
3. Open a terminal inside the extracted `SynTax-Code` folder and run (replace the URL with your repository URL):

```bash
git init
git add .
git commit -m "Initial SynTax Code Android project"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/SynTax-Code.git
git push -u origin main
```

4. Open the repository's **Actions** tab and select **SynTax Code Android APK**. The workflow also starts automatically on pushes to `main` or `master`.
5. When the workflow is green, open its run and download the `SynTax-Code-debug-APK` and `SynTax-Code-release-unsigned-APK` artifacts.

A green GitHub Actions run has **not yet been verified** for this source package. The first run on your repository is the build verification.

## Project layout

```text
SynTax-Code/
├── app/src/main/java/com/syntaxcode/ide/   # Kotlin activity + Android bridge
├── app/src/main/assets/                   # IDE HTML, CSS, JS, brand mark
├── app/src/main/python/                   # Chaquopy Python runner
├── app/src/main/res/                      # Android launcher icon and theme
├── branding/                              # Supplied 512px logo asset
├── .github/workflows/android.yml          # APK build workflow
├── docs/                                  # Architecture and implementation status
├── web/                                   # Desktop browser preview
└── README.md
```

## Security notes

- `.env` and `.env.*` are ignored by Git by default. Never commit real API keys or bot tokens.
- Workspace paths are canonicalized and checked to keep file operations inside the active project.
- Shell commands run with the app's ordinary Android UID, not root. Treat commands as code execution against files available to the app.
- Extension catalogue entries do not download or run third-party code.
- The WebView bridge is intended only for the bundled app page; do not navigate that WebView to arbitrary remote pages while the bridge is attached.

## License

MIT. See [LICENSE](LICENSE).
