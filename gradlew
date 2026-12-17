#!/usr/bin/env bash
# Small bootstrap wrapper. Downloads the pinned Gradle distribution when missing.
set -euo pipefail
GRADLE_VERSION="8.13"
BASE="${GRADLE_USER_HOME:-$HOME/.gradle}/syntax-gradle"
HOME_DIR="$BASE/gradle-$GRADLE_VERSION"
BIN="$HOME_DIR/bin/gradle"
if [[ ! -x "$BIN" ]]; then
  mkdir -p "$BASE"
  ARCHIVE="$BASE/gradle-$GRADLE_VERSION-bin.zip"
  if [[ ! -f "$ARCHIVE" ]]; then
    if command -v curl >/dev/null 2>&1; then
      curl -fL --retry 3 "https://services.gradle.org/distributions/gradle-$GRADLE_VERSION-bin.zip" -o "$ARCHIVE"
    elif command -v wget >/dev/null 2>&1; then
      wget -O "$ARCHIVE" "https://services.gradle.org/distributions/gradle-$GRADLE_VERSION-bin.zip"
    else
      echo "Install curl or wget to download Gradle $GRADLE_VERSION." >&2; exit 1
    fi
  fi
  unzip -q -o "$ARCHIVE" -d "$BASE"
fi
exec "$BIN" "$@"
