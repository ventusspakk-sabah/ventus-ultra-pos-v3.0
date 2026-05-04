# Android Adaptation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Adapt the existing Vite React app so it can be packaged inside a Capacitor Android shell, opened from Android Studio, and also satisfy the project’s first-round PWA installability baseline.

**Architecture:** Keep the current web app as the single UI source, add Capacitor configuration plus an Android shell that consumes the standard Vite build output, and add a minimal PWA layer through manifest cleanup and a lightweight service worker. Avoid native feature integration; focus on packaging, path compatibility, and build/run documentation.

**Tech Stack:** React, TypeScript, Vite, Capacitor, Android Studio, Web App Manifest, lightweight service worker

---

## File Map

- Modify: `package.json`
  Responsibility: add Android / PWA dependencies and scripts for sync / open workflows.
- Create: `capacitor.config.ts`
  Responsibility: define app id, app name, web output directory, Android shell settings.
- Modify: `vite.config.ts`
  Responsibility: align build output and path behavior so static assets work in Android WebView and web.
- Modify: `public/manifest.json`
  Responsibility: replace placeholder manifest values and remote icon URLs with installable local asset references.
- Create: `public/icons/icon-192.png`
  Responsibility: local PWA / Android icon asset.
- Create: `public/icons/icon-512.png`
  Responsibility: local PWA / Android icon asset.
- Create: `public/sw.js`
  Responsibility: minimal service worker for installability and static asset caching.
- Modify: `index.html`
  Responsibility: register service worker safely and reference manifest / theme metadata if needed.
- Create: `android/.gitkeep`
  Responsibility: reserve Android shell directory if the actual shell is generated later in execution.
- Create: `docs/android-setup.md`
  Responsibility: explain install, build, sync, Android Studio open, and debug flow.

## Notes Before Implementation

- Follow `docs/superpowers/specs/2026-05-02-android-adaptation-design.md`.
- Keep web build as the only front-end output source.
- Do not introduce any native plugins unless required for Capacitor baseline boot.
- Do not promise full offline business functionality; the service worker is only for first-round installability.
- Replace the current remote `picsum.photos` manifest icons with local project assets.
- Keep Android work to “shell generated and openable in Android Studio,” not “production native app.”

### Task 1: Add Android And PWA Dependencies

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Write the failing verification**

Run:

```bash
npm ls @capacitor/core @capacitor/cli @capacitor/android
```

Expected: FAIL with missing packages.

- [ ] **Step 2: Update dependency declarations**

Modify `package.json`:

```json
{
  "scripts": {
    "android:sync": "npm run build && npx cap sync android",
    "android:open": "npx cap open android"
  },
  "dependencies": {
    "@capacitor/android": "^7.4.2",
    "@capacitor/core": "^7.4.2"
  },
  "devDependencies": {
    "@capacitor/cli": "^7.4.2"
  }
}
```

- [ ] **Step 3: Install dependencies**

Run:

```bash
npm install
```

Expected: PASS and lockfile updated.

- [ ] **Step 4: Verify dependencies exist**

Run:

```bash
npm ls @capacitor/core @capacitor/cli @capacitor/android
```

Expected: PASS with all three packages listed.

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json
git commit -m "feat: add capacitor dependencies"
```

### Task 2: Add Capacitor Baseline Configuration

**Files:**
- Create: `capacitor.config.ts`

- [ ] **Step 1: Write the failing verification**

Run:

```bash
test -f capacitor.config.ts
```

Expected: FAIL because the config file does not exist.

- [ ] **Step 2: Create the config**

Create `capacitor.config.ts`:

```ts
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.ventusultra.pos',
  appName: 'Ventus Ultra POS',
  webDir: 'dist',
  bundledWebRuntime: false,
  android: {
    allowMixedContent: true
  }
};

export default config;
```

- [ ] **Step 3: Verify the config exists**

Run:

```bash
test -f capacitor.config.ts
```

Expected: PASS

- [ ] **Step 4: Verify Capacitor can read config**

Run:

```bash
npx cap doctor
```

Expected: PASS and config detected.

- [ ] **Step 5: Commit**

```bash
git add capacitor.config.ts
git commit -m "feat: add capacitor config"
```

### Task 3: Fix Manifest And Local App Assets

**Files:**
- Modify: `public/manifest.json`
- Create: `public/icons/icon-192.png`
- Create: `public/icons/icon-512.png`

- [ ] **Step 1: Write the failing verification**

Run:

```bash
python3 - <<'PY'
import json, pathlib
data = json.loads(pathlib.Path('public/manifest.json').read_text())
print(any('http' in icon['src'] for icon in data.get('icons', [])))
PY
```

Expected: output `True`, showing the manifest still points to remote icons.

- [ ] **Step 2: Add local icon assets**

Create placeholder PNG assets at:

```text
public/icons/icon-192.png
public/icons/icon-512.png
```

These can initially be simple branded square icons generated from existing brand colors; do not keep remote URLs.

- [ ] **Step 3: Update manifest**

Modify `public/manifest.json`:

```json
{
  "name": "Ventus Ultra POS",
  "short_name": "VentusPOS",
  "description": "Premium Spa & Massage POS System",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#020617",
  "theme_color": "#10b981",
  "icons": [
    {
      "src": "/icons/icon-192.png",
      "sizes": "192x192",
      "type": "image/png"
    },
    {
      "src": "/icons/icon-512.png",
      "sizes": "512x512",
      "type": "image/png"
    }
  ]
}
```

- [ ] **Step 4: Verify manifest no longer uses remote assets**

Run:

```bash
python3 - <<'PY'
import json, pathlib
data = json.loads(pathlib.Path('public/manifest.json').read_text())
print(any('http' in icon['src'] for icon in data.get('icons', [])))
PY
```

Expected: output `False`

- [ ] **Step 5: Commit**

```bash
git add public/manifest.json public/icons/icon-192.png public/icons/icon-512.png
git commit -m "feat: localize pwa app icons"
```

### Task 4: Add Minimal Service Worker And Registration

**Files:**
- Create: `public/sw.js`
- Modify: `index.html`

- [ ] **Step 1: Write the failing verification**

Run:

```bash
test -f public/sw.js
```

Expected: FAIL because no service worker exists yet.

- [ ] **Step 2: Create service worker**

Create `public/sw.js`:

```js
const CACHE_NAME = 'ventus-ultra-pos-v1';
const CORE_ASSETS = ['/', '/manifest.json', '/icons/icon-192.png', '/icons/icon-512.png'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(CORE_ASSETS))
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
      )
    )
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(response => {
        const responseClone = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, responseClone));
        return response;
      });
    })
  );
});
```

- [ ] **Step 3: Register service worker**

Add near the end of `index.html`:

```html
<script>
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(error => {
        console.error('SW registration failed', error);
      });
    });
  }
</script>
```

- [ ] **Step 4: Verify service worker file exists**

Run:

```bash
test -f public/sw.js
```

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add public/sw.js index.html
git commit -m "feat: add pwa service worker baseline"
```

### Task 5: Align Vite Build For Android Shell

**Files:**
- Modify: `vite.config.ts`

- [ ] **Step 1: Write the failing verification**

Run:

```bash
npm run build
```

Expected: PASS or FAIL, but capture current output to verify whether static asset paths remain web-root absolute and whether additional configuration is needed for Android shell compatibility.

- [ ] **Step 2: Update Vite config for stable output**

Modify `vite.config.ts` to keep web-compatible root output while making the build explicit:

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: '/',
  build: {
    outDir: 'dist',
    sourcemap: false
  }
});
```

If the file already includes equivalent settings, keep them and only add the missing ones.

- [ ] **Step 3: Re-run build**

Run:

```bash
npm run build
```

Expected: PASS

- [ ] **Step 4: Inspect generated manifest/service worker references**

Run:

```bash
python3 - <<'PY'
from pathlib import Path
html = Path('dist/index.html').read_text()
print('/manifest.json' in html or 'manifest.json' in html)
print('/sw.js' in html or 'sw.js' in html)
PY
```

Expected: first line `True`; second line may be `True` only if the registration snippet remains in built HTML.

- [ ] **Step 5: Commit**

```bash
git add vite.config.ts
git commit -m "feat: align vite build for android shell"
```

### Task 6: Generate Android Shell

**Files:**
- Create: `android/.gitkeep`
- Modify: generated Android shell files under `android/`

- [ ] **Step 1: Write the failing verification**

Run:

```bash
test -d android
```

Expected: FAIL because no Android shell exists yet.

- [ ] **Step 2: Generate Android shell**

Run:

```bash
npx cap add android
```

Expected: PASS and `android/` directory created.

- [ ] **Step 3: Sync the latest web build**

Run:

```bash
npm run android:sync
```

Expected: PASS and web assets copied into the Android shell.

- [ ] **Step 4: Verify Android shell exists**

Run:

```bash
test -d android && test -f android/app/build.gradle
```

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add android capacitor.config.ts package.json package-lock.json
git commit -m "feat: add android shell"
```

### Task 7: Add Android Setup Documentation

**Files:**
- Create: `docs/android-setup.md`

- [ ] **Step 1: Write the failing verification**

Run:

```bash
test -f docs/android-setup.md
```

Expected: FAIL because the document does not exist yet.

- [ ] **Step 2: Create the setup guide**

Create `docs/android-setup.md`:

```md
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
4. Open / refresh Android Studio
5. Run on emulator or device

## Troubleshooting

- If the app opens to a blank screen, verify `dist/` exists and rerun `npm run android:sync`
- If Android Studio does not see updated assets, sync again after a fresh web build
- If the manifest or icons do not update, clear app data and reinstall
```

- [ ] **Step 3: Verify the guide exists**

Run:

```bash
test -f docs/android-setup.md
```

Expected: PASS

- [ ] **Step 4: Quick read-through**

Run:

```bash
python3 - <<'PY'
from pathlib import Path
text = Path('docs/android-setup.md').read_text()
print('android:sync' in text and 'android:open' in text)
PY
```

Expected: output `True`

- [ ] **Step 5: Commit**

```bash
git add docs/android-setup.md
git commit -m "docs: add android setup guide"
```

### Task 8: Full Verification

**Files:**
- Modify: none expected
- Test: project-wide verification plus Android shell checks

- [ ] **Step 1: Run test suite**

Run:

```bash
npm test
```

Expected: PASS

- [ ] **Step 2: Run type-check**

Run:

```bash
npm run lint
```

Expected: PASS

- [ ] **Step 3: Run production build**

Run:

```bash
npm run build
```

Expected: PASS

- [ ] **Step 4: Run Android sync verification**

Run:

```bash
npm run android:sync
```

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json capacitor.config.ts public/manifest.json public/sw.js public/icons/icon-192.png public/icons/icon-512.png vite.config.ts index.html android docs/android-setup.md
git commit -m "feat: add android adaptation baseline"
```

## Self-Review

### Spec coverage

- Capacitor dependencies and config: covered in Tasks 1 and 2.
- Android shell generation and Android Studio path: covered in Task 6 and Task 7.
- PWA manifest and icon cleanup: covered in Task 3.
- Minimal service worker and installability baseline: covered in Task 4.
- Build / asset / path compatibility: covered in Task 5.
- Documentation and full verification: covered in Tasks 7 and 8.

### Placeholder scan

- No `TODO`, `TBD`, or deferred implementation placeholders remain.
- Each task includes explicit files, commands, and concrete example content.

### Type consistency

- `capacitor.config.ts` uses `CapacitorConfig`.
- Build output remains `dist`.
- Android scripts remain `android:sync` and `android:open`.
- Service worker path remains `/sw.js`.

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-05-02-android-adaptation.md`. Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?
