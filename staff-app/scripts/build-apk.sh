#!/usr/bin/env bash
# Builds a signed APK that installs on a phone without the Play Store.
# Needs Java 17, ANDROID_HOME, and the signing key. Every version must be signed with the same key,
# or phones refuse the update: KEYSTORE=/path/key.jks KEYSTORE_PASSWORD=... scripts/build-apk.sh out.apk
set -euo pipefail
: "${ANDROID_HOME:?}" "${KEYSTORE:?}" "${KEYSTORE_PASSWORD:?}"
out=$(realpath -m "${1:-alfa-hrms-staff.apk}")
cd "$(dirname "$0")/.."

npx expo prebuild --platform android --no-install
(cd android && ./gradlew assembleRelease --no-daemon -PreactNativeArchitectures="${ARCHS:-arm64-v8a,armeabi-v7a}")

tools="$ANDROID_HOME/build-tools/$(ls "$ANDROID_HOME/build-tools" | sort -V | tail -1)"
"$tools/zipalign" -f -P 16 4 android/app/build/outputs/apk/release/app-release.apk "$out.aligned"
"$tools/apksigner" sign --ks "$KEYSTORE" --ks-pass env:KEYSTORE_PASSWORD --out "$out" "$out.aligned"
rm -f "$out.aligned" "$out.idsig"
"$tools/apksigner" verify --print-certs "$out" | head -2
echo "$out"
