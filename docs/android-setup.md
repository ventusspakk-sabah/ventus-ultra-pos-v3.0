# Android Setup

## Prerequisites

- Node.js installed
- Android Studio installed
- Android SDK configured

## Install dependencies

```bash
npm install
```

## Build web assets

```bash
npm run build
```

## Sync Android shell

```bash
npm run android:sync
```

## Open in Android Studio

```bash
npm run android:open
```

## Typical workflow

1. Make frontend changes
2. Run `npm run build`
3. Run `npm run android:sync`
4. Open or refresh Android Studio
5. Run on emulator or device

## Delivery Types

### Debug APK

- 用途：內測、UAT、客戶試裝
- 來源：`assembleDebug` 或 GitHub Actions `Android Debug APK`
- 特點：可直接安裝，不適合正式上架

### Release APK

- 用途：企業內部分發或正式簽章測試
- 來源：`assembleRelease`
- 特點：需要 release keystore 簽章

### Release AAB

- 用途：Google Play 上架
- 來源：`bundleRelease`
- 特點：需要 release keystore 簽章，Play 商店優先使用 AAB

## Signing

- Debug build 使用 debug keystore
- Release APK / AAB 必須使用 release keystore
- 請保存 keystore、alias、keystore password、key password
- 若要接 GitHub Actions release 流程，需改用 secrets 管理簽章資料

### GitHub Secrets 命名

- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

`ANDROID_KEYSTORE_BASE64` 是把 release keystore 先做 Base64 編碼後再存入 GitHub Secrets。

### Release Workflow

- Debug 產物：`.github/workflows/android-debug-apk.yml`
- Release 產物：`.github/workflows/android-release.yml`
- Release workflow 會輸出：
  - signed `app-release.apk`
  - signed `app-release.aab`

若 GitHub Secrets 不完整，release workflow 會直接失敗並提示缺少哪個 secret。

## Repeat After Every Edit

每次前端改動後，請固定重跑以下順序：

1. `npm run build`
2. `npm run android:sync`
3. 在 Android Studio 重新同步 / 重建

只有 `sync` 後，Android shell 才會拿到最新 web assets。

## Troubleshooting

- If the app opens to a blank screen, verify `dist/` exists and rerun `npm run android:sync`
- If Android Studio does not see updated assets, sync again after a fresh web build
- If the manifest or icons do not update, clear app data and reinstall
- If you are preparing a release build, verify signing config before `assembleRelease` / `bundleRelease`
- If GitHub Actions release build fails early, check whether the four Android signing secrets are present and valid
