#!/bin/bash
# Baut die Android-App. Aufruf: tools/build-apk.sh debug   (oder: release)
# Benötigt: ~/Android-Tools (JDK 21 + Android SDK), siehe docs/ANDROID.md
set -e
MODE="${1:-debug}"
cd "$(dirname "$0")/.."
export JAVA_HOME="$HOME/Android-Tools/jdk"
export ANDROID_HOME="$HOME/Android-Tools/sdk"
export PATH="$JAVA_HOME/bin:$PATH"
bash tools/sync-web.sh
cd app
npx cap sync android
cd android
echo "sdk.dir=$ANDROID_HOME" > local.properties
if [ "$MODE" = "release" ]; then ./gradlew bundleRelease assembleRelease; else ./gradlew assembleDebug; fi
echo
find app/build/outputs \( -name '*.apk' -o -name '*.aab' \) -exec ls -la {} \;
