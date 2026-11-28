# Mobile packaging verification — 2026-11-28

**Revision:** `f39b631` (Android APK built from `dist/app` produced at `00a4e38`/OTA `1.1.19`; the later commits are documentation, the native strip step and the iOS build-number bump)
**Environment:** macOS (darwin, arm64), Xcode 27.0 (27A266a), Node/npm from the repository, Gradle 8.14.3, JDK 21.0.12.1 (`/opt/homebrew/opt/openjdk@21`), Android SDK at `/Users/phila/Library/Android/sdk`
**Owner request:** document the 2026-11-28 walkthrough, package Android and iOS, push to GitHub, install on the paired iPhone

## Android

Procedure:

```
npm run build:app
node scripts/strip-native-ota-archives.mjs
npx cap sync android
cd android && JAVA_HOME=<jdk21> ./gradlew assembleDebug
```

Result:

- `BUILD SUCCESSFUL`, 247 tasks.
- Output: `android/app/build/outputs/apk/debug/app-debug.apk`
- Size: 28 MB on disk (51,300,040 bytes uncompressed, 1074 entries)
- SHA-256: `a9234db94e25db674efdc1358b5bc0a94f6a3d2690111ab19727582754b64826`
- No `assets/public/updates/*.zip` entries remain in the APK.

Findings:

1. The first `assembleDebug` failed with `Unsupported class file major version 71` because the shell's `JAVA_HOME` pointed at Homebrew OpenJDK 27. Re-running with JDK 21 succeeded.
2. The first successful APK was 320 MB. Cause: `vite build` copies `public/updates/*.zip` into `dist/app`, and `cap sync` copied every historical OTA archive into `assets/public/updates`. Added `scripts/strip-native-ota-archives.mjs` and wired it into `native:sync`, `native:ios` and `native:android`.
3. Overwriting the 320 MB APK in place left a 306 MB zero-filled gap before `AndroidManifest.xml`, so the file still reported 320 MB after the archives were removed. Deleting the APK and re-running `assembleDebug` produced the correct 28 MB package.

Publication:

- Release `android-preview-2026-11-28`, pre-release, asset `LuLu-Notes-Android-preview.apk`, HTTP 200 on the download URL.
- README and `docs/mobile-installation.md` links updated to the new tag.

## iOS

Procedure:

```
node scripts/bump-ios-build-number.mjs   # 20 -> 21
npx cap sync ios
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug \
  -destination 'id=00008110-000204493CBA401E' -allowProvisioningUpdates build
```

Result: **BLOCKED**, not installed.

1. First attempt: `Timed out waiting for all destinations matching the provided destination specifier to become available`. `xcrun devicectl` then reported the paired iPhone 13 Pro Max as `unavailable`; the device had dropped off the local network or was locked.
2. Second attempt with `-destination 'generic/platform=iOS'`: build failed at signing with
   - `Unable to log in with account 'philamteshani@me.com'. The login details for account 'philamteshani@me.com' were rejected.`
   - `No profiles for 'org.khora.lulu' were found`.
3. `security find-identity -v -p codesigning` still shows one valid identity: `Apple Development: philamteshani@me.com (8KTH25D775)`.
4. No provisioning profiles exist in `~/Library/MobileDevice/Provisioning Profiles` or `~/Library/Developer/Xcode/UserData/Provisioning Profiles`. The previously installed profile expired on 2026-11-02.

Required owner action: sign in to Xcode with the Apple ID again (Xcode > Settings > Accounts), accept any two-factor prompt, and connect/unlock the iPhone. Then rerun the generic build and install with `xcrun devicectl device install`.

## Limitations

- The Android APK has not been installed on a physical Android device in this run; no Android device was attached (`adb devices` empty).
- The iOS build number was bumped to 21 but no build 21 binary was produced or installed.
- The web bundle in the APK is the deployed `1.1.19` assets; the phase 002 requirements are documentation only and are not implemented.
