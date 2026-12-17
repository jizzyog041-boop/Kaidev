# Architecture

## Android host

`MainActivity` hosts the local IDE asset bundle inside a WebView managed by Jetpack Compose. The WebView is configured for JavaScript and DOM storage, blocks top-level navigation away from bundled `file:///android_asset/` content, and registers the `AndroidBridge` JavaScript interface only for this bundled application context. Monaco is currently loaded from a pinned HTTPS CDN and therefore remains an external script dependency.

## Workspace

Project folders are stored under `filesDir/syntax-workspaces/<project>`. Every relative path is canonicalized and checked against the active project root. This is app-private storage, not an SAF tree-backed provider.

## Python

Chaquopy embeds Python 3.13. `syntax_runner.py` sets the project working directory, adds the workspace to `sys.path`, loads the `.env` file, captures stdout/stderr and executes the selected script. Cancellation is cooperative at Python line boundaries.

## Shell

The terminal starts `/system/bin/sh -c <command>` with the active project as its working directory. It runs under the app process UID, not root. It is a one-command runner rather than a full PTY shell. Commands such as `node`, `npm` and CLI `pip` are not bundled.

## Extensions

The Marketplace view is a UI catalogue and local state model. Install/enable/disable/uninstall actions update local WebView storage, but no extension package is downloaded, verified, loaded or executed. The view must not be presented as a VS Code-compatible extension host.
