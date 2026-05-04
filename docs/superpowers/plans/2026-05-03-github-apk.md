# GitHub APK Build Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a GitHub Actions workflow that builds a debug APK from this exact project and makes it downloadable as an Actions artifact.

**Architecture:** The implementation keeps the current Capacitor + Android project intact and adds a minimal CI path on GitHub. The workflow will reuse the existing project commands (`npm install`, `npm run android:sync`, `android/gradlew assembleDebug`) so the cloud build stays aligned with the local Android flow instead of inventing a second packaging process.

**Tech Stack:** GitHub Actions, YAML, Node.js, npm, Capacitor, Gradle, Android debug APK

---

## File Structure

- Create: `.github/workflows/android-debug-apk.yml`
  - Responsibility: GitHub Actions workflow to build and upload `app-debug.apk`
- Modify: `android/gradle/wrapper/gradle-wrapper.properties`
  - Responsibility: increase wrapper download timeout for more reliable CI downloads
- Create: `docs/github-apk-build.md`
  - Responsibility: short user guide for uploading the repo, running Actions, and downloading the APK
- Reference: `package.json`
  - Responsibility: source of truth for `npm run android:sync`
- Reference: `docs/superpowers/specs/2026-05-03-github-apk-design.md`
  - Responsibility: approved scope and non-goals

### Task 1: Stabilize Gradle Wrapper For CI

**Files:**
- Modify: `android/gradle/wrapper/gradle-wrapper.properties`

- [ ] **Step 1: Write the failing expectation in the plan**

The current file contains:

```properties
networkTimeout=10000
```

This is too low for cloud downloads and can cause intermittent Gradle wrapper failures in GitHub Actions. The expected new value is:

```properties
networkTimeout=60000
```

- [ ] **Step 2: Edit the file with the minimal change**

Change only this line:

```properties
-networkTimeout=10000
+networkTimeout=60000
```

Do not modify the distribution URL or any other wrapper setting.

- [ ] **Step 3: Verify the file change**

Read back `android/gradle/wrapper/gradle-wrapper.properties` and confirm:

- `distributionUrl` still points to `gradle-8.11.1-all.zip`
- `networkTimeout=60000`
- no other lines changed

Expected result: only CI download tolerance improved.

- [ ] **Step 4: Commit**

If the workspace is a git repository:

```bash
git add android/gradle/wrapper/gradle-wrapper.properties
git commit -m "ci: increase gradle wrapper timeout"
```

If the workspace is not a git repository, skip commit and record that fact in the execution summary.

### Task 2: Add GitHub Actions APK Workflow

**Files:**
- Create: `.github/workflows/android-debug-apk.yml`
- Reference: `package.json`

- [ ] **Step 1: Write the workflow file**

Create `.github/workflows/android-debug-apk.yml` with this content:

```yml
name: Android Debug APK

on:
  workflow_dispatch:
  push:
    branches:
      - main

jobs:
  build-apk:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm

      - name: Setup Java
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: 21

      - name: Install dependencies
        run: npm install

      - name: Sync Android project
        run: npm run android:sync

      - name: Build debug APK
        working-directory: android
        run: ./gradlew assembleDebug

      - name: Upload debug APK
        uses: actions/upload-artifact@v4
        with:
          name: ventus-ultra-pos-debug-apk
          path: android/app/build/outputs/apk/debug/app-debug.apk
          if-no-files-found: error
```

- [ ] **Step 2: Verify the workflow structure**

Read back `.github/workflows/android-debug-apk.yml` and confirm:

- includes `workflow_dispatch`
- includes `push` on `main`
- uses `actions/checkout@v4`
- uses `actions/setup-node@v4`
- uses `actions/setup-java@v4`
- runs `npm install`
- runs `npm run android:sync`
- runs `./gradlew assembleDebug`
- uploads `android/app/build/outputs/apk/debug/app-debug.apk`

Expected result: the workflow is minimal, readable, and fully aligned with the existing project build path.

- [ ] **Step 3: Perform a local static verification**

Because GitHub Actions does not run locally here, verify logically that:

- the path `android/app/build/outputs/apk/debug/app-debug.apk` matches Gradle debug output conventions
- `npm run android:sync` exists in `package.json`
- `android/gradlew` exists in the repository

Expected result: all referenced commands and paths exist in the current project.

- [ ] **Step 4: Commit**

If git is available:

```bash
git add .github/workflows/android-debug-apk.yml
git commit -m "ci: add github apk build workflow"
```

If not, skip commit and report it.

### Task 3: Add Short GitHub Usage Guide

**Files:**
- Create: `docs/github-apk-build.md`
- Reference: `.github/workflows/android-debug-apk.yml`

- [ ] **Step 1: Write the guide**

Create `docs/github-apk-build.md` with content covering exactly these sections:

```md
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
```

- [ ] **Step 2: Verify the guide**

Read back `docs/github-apk-build.md` and confirm:

- instructions match the actual workflow name `Android Debug APK`
- artifact name matches `ventus-ultra-pos-debug-apk`
- the guide clearly states `debug APK`
- no mention of Play Store, release signing, or keystore steps

Expected result: the user can follow the guide without needing Android Studio.

- [ ] **Step 3: Commit**

If git is available:

```bash
git add docs/github-apk-build.md
git commit -m "docs: add github apk build guide"
```

If not, skip commit and note it.

### Task 4: Final Consistency Check

**Files:**
- Verify: `.github/workflows/android-debug-apk.yml`
- Verify: `android/gradle/wrapper/gradle-wrapper.properties`
- Verify: `docs/github-apk-build.md`
- Reference: `docs/superpowers/specs/2026-05-03-github-apk-design.md`

- [ ] **Step 1: Check spec coverage**

Confirm the final files satisfy every core requirement from the approved spec:

- GitHub Actions workflow exists
- output is a downloadable `debug APK`
- workflow is based on the current project, not a second app
- no release signing or store publishing was added
- a short usage guide exists
- CI stability was improved only via wrapper timeout tuning

Expected result: full coverage with no scope creep.

- [ ] **Step 2: Check for path and naming consistency**

Confirm all names match across files:

- workflow filename: `.github/workflows/android-debug-apk.yml`
- workflow display name: `Android Debug APK`
- artifact name: `ventus-ultra-pos-debug-apk`
- APK path: `android/app/build/outputs/apk/debug/app-debug.apk`

Expected result: the user will not see conflicting names in docs vs workflow.

- [ ] **Step 3: Check that no business code changed**

Confirm only these implementation files changed:

- `android/gradle/wrapper/gradle-wrapper.properties`
- `.github/workflows/android-debug-apk.yml`
- `docs/github-apk-build.md`

Expected result: this remains an APK build pipeline change only.

- [ ] **Step 4: Record environment limitation**

In the execution summary, state clearly that:

- local GitHub Actions execution is not available here
- the workflow must be validated by pushing to GitHub and running it there
- if the repository is not a git repo locally, commit steps were skipped honestly

Expected result: the handoff is accurate and not overstated.
