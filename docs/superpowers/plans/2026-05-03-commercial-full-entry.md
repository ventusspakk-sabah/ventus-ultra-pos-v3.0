# Commercial Full Entry Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a commercial-grade entry layer so the app no longer drops straight into the system, supports first-time setup, and allows PIN `2166` to enter the full app as `Admin + PRO`.

**Architecture:** Keep the existing business system intact and add a small entry-state layer around it. A focused helper will own initialization state, default commercial admin identity, and default `PRO` subscription state; `PosContext` and `App.tsx` will consume that helper so startup routing becomes deterministic and the existing post-login views remain unchanged.

**Tech Stack:** React, TypeScript, localStorage, Vitest, existing `PosContext`, existing subscription and role access logic

---

## File Structure

- Create: `src/lib/commercialEntry.ts`
  - Responsibility: entry-state helper for initialization flag, default `2166` admin login, and default `PRO` subscription payload
- Create: `src/lib/commercialEntry.test.ts`
  - Responsibility: verify initialization routing and default commercial login behavior
- Modify: `src/context/PosContext.tsx`
  - Responsibility: store initialization flag, startup view, and default subscription state wiring
- Modify: `src/App.tsx`
  - Responsibility: render setup/login/main shell correctly and block direct entry before initialization/login

### Task 1: Add Commercial Entry Helper With Failing Tests

**Files:**
- Create: `src/lib/commercialEntry.test.ts`
- Create: `src/lib/commercialEntry.ts`

- [ ] **Step 1: Write the failing test for startup route selection**

Create `src/lib/commercialEntry.test.ts` with this first test:

```ts
import { describe, expect, it } from 'vitest';
import { getStartupView } from './commercialEntry';

describe('commercialEntry', () => {
  it('routes to setup when app is not initialized', () => {
    expect(
      getStartupView({
        setupCompleted: false,
        currentUser: null
      })
    ).toBe('SETUP');
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run:

```bash
npm test -- src/lib/commercialEntry.test.ts
```

Expected:

- FAIL because `./commercialEntry` or `getStartupView` does not exist yet

- [ ] **Step 3: Write minimal helper implementation**

Create `src/lib/commercialEntry.ts` with:

```ts
export type EntryView = 'SETUP' | 'LOGIN' | 'DIRECTORY';

export function getStartupView(input: {
  setupCompleted: boolean;
  currentUser: any | null;
}): EntryView {
  if (!input.setupCompleted) return 'SETUP';
  if (!input.currentUser) return 'LOGIN';
  return 'DIRECTORY';
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run:

```bash
npm test -- src/lib/commercialEntry.test.ts
```

Expected:

- PASS

- [ ] **Step 5: Commit**

If git is available:

```bash
git add src/lib/commercialEntry.ts src/lib/commercialEntry.test.ts
git commit -m "feat: add commercial entry startup helper"
```

If the workspace is not a git repository, skip commit and report it honestly.

### Task 2: Add Default 2166 Admin + PRO Behavior

**Files:**
- Modify: `src/lib/commercialEntry.test.ts`
- Modify: `src/lib/commercialEntry.ts`

- [ ] **Step 1: Write failing tests for default admin login and subscription**

Append these tests to `src/lib/commercialEntry.test.ts`:

```ts
import {
  buildDefaultCommercialAdmin,
  buildDefaultCommercialSubscription,
  isDefaultCommercialPin
} from './commercialEntry';

it('recognizes 2166 as the default commercial pin', () => {
  expect(isDefaultCommercialPin('2166')).toBe(true);
  expect(isDefaultCommercialPin('0000')).toBe(false);
});

it('builds the default commercial admin as Admin', () => {
  const user = buildDefaultCommercialAdmin('Ventus Admin');
  expect(user.role).toBe('Admin');
  expect(user.isManager).toBe(true);
  expect(user.pin).toBe('2166');
  expect(user.name).toBe('Ventus Admin');
});

it('builds the default commercial subscription as PRO', () => {
  const subscription = buildDefaultCommercialSubscription();
  expect(subscription.plan_code).toBe('PRO');
  expect(subscription.tax_addon_enabled).toBe(0);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run:

```bash
npm test -- src/lib/commercialEntry.test.ts
```

Expected:

- FAIL because the new exports do not exist yet

- [ ] **Step 3: Implement the minimal helper behavior**

Update `src/lib/commercialEntry.ts` to:

```ts
export type EntryView = 'SETUP' | 'LOGIN' | 'DIRECTORY';

export function getStartupView(input: {
  setupCompleted: boolean;
  currentUser: any | null;
}): EntryView {
  if (!input.setupCompleted) return 'SETUP';
  if (!input.currentUser) return 'LOGIN';
  return 'DIRECTORY';
}

export function isDefaultCommercialPin(pin: string) {
  return pin === '2166';
}

export function buildDefaultCommercialAdmin(adminName?: string) {
  return {
    id: 'DEFAULT-ADMIN',
    name: adminName?.trim() || 'Ventus Admin',
    role: 'Admin',
    pin: '2166',
    isManager: true
  };
}

export function buildDefaultCommercialSubscription() {
  return {
    plan_code: 'PRO',
    billing_cycle: 'monthly',
    tax_addon_enabled: 0
  };
}

export function buildDefaultCommercialPolicy() {
  return {
    isPaid: true,
    historyDays: null,
    canExport: true,
    canUseAdvancedSearch: true,
    canUseTaxReports: false,
    maxAdminLogins: null,
    canCreateStaffLogin: true
  };
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run:

```bash
npm test -- src/lib/commercialEntry.test.ts
```

Expected:

- PASS

- [ ] **Step 5: Commit**

If git is available:

```bash
git add src/lib/commercialEntry.ts src/lib/commercialEntry.test.ts
git commit -m "feat: add default commercial admin login"
```

Otherwise skip and report.

### Task 3: Wire Setup State Into PosContext

**Files:**
- Modify: `src/context/PosContext.tsx`
- Reference: `src/lib/commercialEntry.ts`

- [ ] **Step 1: Add a failing test for startup view helper behavior already covering context needs**

Do not create a new context test. Reuse the helper test by adding:

```ts
it('routes to login when setup is complete but user is missing', () => {
  expect(
    getStartupView({
      setupCompleted: true,
      currentUser: null
    })
  ).toBe('LOGIN');
});

it('routes to directory when setup is complete and user exists', () => {
  expect(
    getStartupView({
      setupCompleted: true,
      currentUser: { id: 'DEFAULT-ADMIN' }
    })
  ).toBe('DIRECTORY');
});
```

- [ ] **Step 2: Run the test to verify the new expectations fail if helper is incomplete**

Run:

```bash
npm test -- src/lib/commercialEntry.test.ts
```

Expected:

- FAIL only if startup helper behavior is missing
- If it already passes, proceed without changing the helper

- [ ] **Step 3: Update PosContext startup state**

In `src/context/PosContext.tsx`, import:

```ts
import {
  buildDefaultCommercialPolicy,
  buildDefaultCommercialSubscription,
  getStartupView
} from '../lib/commercialEntry';
```

Add a persisted setup flag near the other startup state:

```ts
const [setupCompleted, setSetupCompleted] = useState(() => localStorage.getItem('commercialSetupCompleted') === 'true');
```

Replace:

```ts
const [view, setView] = useState('DIRECTORY');
```

with:

```ts
const [view, setView] = useState(() =>
  getStartupView({
    setupCompleted: localStorage.getItem('commercialSetupCompleted') === 'true',
    currentUser: null
  })
);
```

Persist the setup flag in the existing persistence effect:

```ts
localStorage.setItem('commercialSetupCompleted', String(setupCompleted));
```

Add a new effect that keeps view aligned with auth/setup state:

```ts
useEffect(() => {
  setView(getStartupView({ setupCompleted, currentUser }));
}, [setupCompleted, currentUser]);
```

Add these fields to the provider value:

```ts
setupCompleted,
setSetupCompleted,
setSubscriptionInfo,
setSubscriptionPolicy,
```

If `subscriptionInfo` or `subscriptionPolicy` are empty immediately after setup/login, initialize them with:

```ts
setSubscriptionInfo(buildDefaultCommercialSubscription());
setSubscriptionPolicy(buildDefaultCommercialPolicy());
```

- [ ] **Step 4: Run the helper test to verify startup logic stays green**

Run:

```bash
npm test -- src/lib/commercialEntry.test.ts
```

Expected:

- PASS

- [ ] **Step 5: Commit**

If git is available:

```bash
git add src/context/PosContext.tsx src/lib/commercialEntry.ts src/lib/commercialEntry.test.ts
git commit -m "feat: add commercial setup state"
```

Otherwise skip and report.

### Task 4: Add Setup Screen And Gate Entry In App

**Files:**
- Modify: `src/App.tsx`
- Reference: `src/context/PosContext.tsx`
- Reference: `src/lib/commercialEntry.ts`

- [ ] **Step 1: Add a failing test for named admin behavior**

Append to `src/lib/commercialEntry.test.ts`:

```ts
it('falls back to default admin name when setup name is empty', () => {
  expect(buildDefaultCommercialAdmin('').name).toBe('Ventus Admin');
});
```

- [ ] **Step 2: Run the test to verify it fails if fallback is missing**

Run:

```bash
npm test -- src/lib/commercialEntry.test.ts
```

Expected:

- FAIL only if fallback is missing
- If already green, continue

- [ ] **Step 3: Implement setup and login gating in App**

In `src/App.tsx`, destructure from `usePos()`:

```ts
setupCompleted,
setSetupCompleted,
setSubscriptionInfo,
setSubscriptionPolicy,
```

Also import:

```ts
import {
  buildDefaultCommercialAdmin,
  buildDefaultCommercialPolicy,
  buildDefaultCommercialSubscription,
  isDefaultCommercialPin
} from './lib/commercialEntry';
```

Add local state:

```ts
const [setupStoreName, setSetupStoreName] = useState('');
const [setupAdminName, setSetupAdminName] = useState('');
```

Before the existing `if (view === 'LOGIN')` branch, add a setup screen branch:

```tsx
  if (view === 'SETUP') return (
    <div className={cn("h-[100dvh] w-full flex flex-col items-center justify-center p-6", isDark ? "bg-zinc-950 text-white" : "bg-slate-50 text-slate-800")}>
      <div className={cn("w-full max-w-md rounded-[2rem] border p-6 shadow-2xl", isDark ? "bg-zinc-900 border-zinc-800" : "bg-white border-slate-100")}>
        <h1 className="text-2xl font-black tracking-tight mb-2">商用初始化</h1>
        <p className="text-sm opacity-60 mb-6">完成首次设置后，使用 PIN `2166` 登录高级管理员账号。</p>
        <div className="space-y-4">
          <input
            value={setupStoreName}
            onChange={(e) => setSetupStoreName(e.target.value)}
            placeholder="商家 / 门店名称"
            className="w-full rounded-2xl border px-4 py-3"
          />
          <input
            value={setupAdminName}
            onChange={(e) => setSetupAdminName(e.target.value)}
            placeholder="管理员显示名称"
            className="w-full rounded-2xl border px-4 py-3"
          />
          <button
            onClick={() => {
              setSetupCompleted(true);
              setSubscriptionInfo(buildDefaultCommercialSubscription());
              setSubscriptionPolicy(buildDefaultCommercialPolicy());
              if (setupStoreName.trim()) {
                setCurrentStore((prev: any) => prev ? { ...prev, name: setupStoreName.trim() } : prev);
              }
              setCurrentUser(null);
              setView('LOGIN');
            }}
            className="w-full rounded-2xl bg-slate-900 text-white py-3 font-black"
          >
            完成初始化
          </button>
        </div>
      </div>
    </div>
  );
```

Inside the existing PIN login flow in the `view === 'LOGIN'` branch, replace the current async body with logic that first checks:

```ts
if (isDefaultCommercialPin(nextPin)) {
  const user = buildDefaultCommercialAdmin(setupAdminName);
  setCurrentUser(user);
  setSubscriptionInfo(buildDefaultCommercialSubscription());
  setSubscriptionPolicy(buildDefaultCommercialPolicy());
  setView('DIRECTORY');
  setPin('');
  return;
}
```

Keep the existing `loginWithPinApi` path after this branch so current API login still works.

- [ ] **Step 4: Run the helper test to verify fallback behavior passes**

Run:

```bash
npm test -- src/lib/commercialEntry.test.ts
```

Expected:

- PASS

- [ ] **Step 5: Commit**

If git is available:

```bash
git add src/App.tsx src/lib/commercialEntry.ts src/lib/commercialEntry.test.ts src/context/PosContext.tsx
git commit -m "feat: add commercial setup and default admin entry"
```

Otherwise skip and report.

### Task 5: Verify No Direct Entry And Preserve Full App Flow

**Files:**
- Verify: `src/App.tsx`
- Verify: `src/context/PosContext.tsx`
- Verify: `src/lib/commercialEntry.ts`
- Test: `src/lib/commercialEntry.test.ts`

- [ ] **Step 1: Run the focused helper test suite**

Run:

```bash
npm test -- src/lib/commercialEntry.test.ts
```

Expected:

- PASS
- Covers setup route, login route, directory route, `2166`, default admin role, and `PRO` subscription

- [ ] **Step 2: Run a broader safety check**

Run:

```bash
npm run lint
```

Expected:

- PASS with no TypeScript errors

- [ ] **Step 3: Run a production build check**

Run:

```bash
npm run build
```

Expected:

- PASS

- [ ] **Step 4: Manually verify the intended runtime flow**

Confirm from code behavior that:

- first launch goes to `SETUP`
- completing setup moves to `LOGIN`
- entering `2166` moves to `DIRECTORY`
- login sets `Admin`
- login sets subscription to `PRO`
- post-login views remain the existing full app views

Expected result: commercial entry layer is added without changing the main business system behavior.

- [ ] **Step 5: Commit**

If git is available:

```bash
git add src/App.tsx src/context/PosContext.tsx src/lib/commercialEntry.ts src/lib/commercialEntry.test.ts
git commit -m "test: verify commercial full entry flow"
```

If not, skip and report the real environment constraint.
