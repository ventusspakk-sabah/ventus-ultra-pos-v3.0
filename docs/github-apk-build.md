# GitHub APK Build

## 1. Upload the project to GitHub

- Create a new GitHub repository
- Upload this project
- Make sure `.github/workflows/android-debug-apk.yml` is included

## 2. Run the workflow

- Open the repository on GitHub
- Click `Actions`
- Open `Android Debug APK`
- Click `Run workflow`

## 3. Download the APK

- Wait for the workflow to finish
- Open the successful run
- Download the artifact `ventus-ultra-pos-debug-apk`
- Unzip it to get `app-debug.apk`

## 4. Install on Android

- Send `app-debug.apk` to your Android phone
- Allow installation from unknown sources if needed
- Install and open the app

## 5. Notes

- This workflow builds a `debug APK`
- It is suitable for internal installation, testing, and store trial runs
- It is not the signed Play Store release version

## Release Deliveries

### Release APK

- For internal signed distribution
- Requires Android release signing
- Typical Gradle target: `assembleRelease`
- GitHub workflow: `Android Release Packages`

### Release AAB

- For Google Play submission
- Requires Android release signing
- Typical Gradle target: `bundleRelease`
- GitHub workflow: `Android Release Packages`

## Required Signing Inputs For Release

- Release keystore file
- Keystore password
- Key alias
- Key password

## Recommended GitHub Secrets

- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

## How Release Workflow Works

1. Install dependencies
2. Run `npm run android:sync`
3. Decode keystore from `ANDROID_KEYSTORE_BASE64`
4. Run `./gradlew assembleRelease bundleRelease`
5. Upload:
   - `ventus-ultra-pos-release-apk`
   - `ventus-ultra-pos-release-aab`

若未準備以上資料，請只使用 debug APK 進行內測，不要把 debug APK 當成正式發布包。

## Recommended Rule

- Debug APK：給測試與驗收
- Release APK：給企業內部分發
- Release AAB：給商店上架
