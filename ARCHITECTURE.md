# MiniCRM Architecture & Bombadil (ELI5 Guide)

Welcome! This guide explains **what Bombadil is (like you're 5)**, **how MiniCRM is built**, and **how the two talk to each other**.

---

## Part 1: Bombadil Explained Like You're 5

Imagine you built a big Lego castle (your web app).

### Normal Tests (E2E Scripts like Playwright/Cypress)
Normal tests are like giving a friend a strict checklist:
> *"Open the front door. Walk 3 steps straight. Sit in the red chair. Did the chair break? No? Great, castle is safe!"*

That's useful, **but** what if someone climbs through a window, jumps on the bed twice super fast, shrinks the castle to half-size, and then tries to pull out a brick from the bottom wall? Your checklist never tried that!

### Bombadil (Property-Based Browser Testing)
Bombadil is like letting a **hyperactive, curious robot-toddler** loose inside your Lego castle — while a **strict referee** watches every single second.

1. **The Robot-Toddler (Action Generators):**
   Bombadil opens your real app in Chrome and starts pushing buttons, typing weird text, double-clicking, resizing the screen to phone size, hitting `Escape`, hitting the browser Back button, and refreshing the page — hundreds of times a minute in random orders you would never think to script.

2. **The Glasses (Extractors — `extract`):**
   After every single click, the referee looks through special glasses at the page (the DOM) and the app's notebook (`localStorage`) to read facts like:
   - *"How many deals are there?"*
   - *"What number is shown on the Dashboard?"*
   - *"Are any two contacts using the same email?"*

3. **The Rules of the Castle (Temporal Properties — `always` / `eventually`):**
   Instead of checking one script, you tell the referee universal rules:
   - **`always` (Invariants):** *"At NO moment — ever — can a deal have a negative price!"*
   - **`eventually` (Liveness):** *"Whenever a popup toast appears, it MUST disappear within 6 seconds!"*
   - **`now` + `next` (Before & After):** *"If you check off a task, the linked deal MUST NOT secretly change!"*
   - **`noResourceLeak`:** *"Opening and closing popups shouldn't leave invisible trash piling up in Chrome's memory!"*

4. **Catching & Replaying Bugs (`inspect`, `reproduce`, `shrink`):**
   The split-second ANY rule breaks, the referee blows the whistle, stops the robot, and hands you:
   - **The exact video/screenshots (`bombadil browser inspect`)** of what happened.
   - **A replay button (`--reproduce`)** to watch it happen again.
   - **A shrinker (`bombadil browser shrink`)** that turns a messy 200-click tantrum into the tiny 2-click recipe that breaks your castle!

---

## Part 2: How MiniCRM Works (The Big Picture)

MiniCRM has **no backend server and no database**. Everything lives in your browser using React state + `localStorage`, which makes it fast, beginner-friendly, and easy to reset or break on purpose.

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                             Browser (Next.js)                           │
│                                                                         │
│  Pages (UI)                                                             │
│  ├── /            Landing        (explains the app, links into the CRM) │
│  ├── /dashboard   Dashboard      (reads derived metrics only)           │
│  ├── /contacts    Contacts       (CRUD, search, filter, detail modal)   │
│  ├── /companies   Companies      (CRUD, associated contacts & deals)    │
│  ├── /deals       Deals          (CRUD, inline stage changes, filters)  │
│  ├── /activities  Activities     (CRUD, complete toggle, filters)       │
│  └── /bombadil    Bombadil Lab   (walkthrough, Bug Lab, live explorer)  │
│                               │                                         │
│                               ▼                                         │
│  React Contexts (src/context/)                                          │
│  ├── CRMProvider    Holds live state + stateRef + Bug Lab switches      │
│  └── ToastProvider  Shows auto-dismissing success / error / info toasts │
│                               │                                         │
│                               ▼                                         │
│  Pure Business Logic (src/lib/crm-logic.ts)                             │
│  ├── Validates all 10 business rules before changing anything           │
│  ├── Returns { ok: true, state, data } OR { ok: false, error }          │
│  └── Computes Dashboard metrics on the fly (never stores duplicates!)   │
│                               │                                         │
│                               ▼                                         │
│  Persistence (src/lib/storage.ts + src/lib/bug-lab.ts)                  │
│  ├── localStorage["minicrm_state_v1"]     (companies/contacts/deals/act)│
│  └── localStorage["minicrm_bug_flags_v1"] (Bug Lab flags, all OFF by default)
└─────────────────────────────────────────────────────────────────────────┘
```

### The One Golden Rule of MiniCRM's Architecture

> **UI components never mutate data directly, and Dashboard numbers are never stored.**

Every button click calls a method on `useCRM()` (like `addDeal`, `setDealStage`, or `removeCompany`). That method runs a **pure function** in `src/lib/crm-logic.ts`:
- If a business rule would be broken (like a duplicate email or negative deal value), it returns `{ ok: false, error: "..." }` and **nothing changes**.
- If valid, it returns a brand-new `CRMState` object, saves it **immediately** to `localStorage`, and updates React.
- The Dashboard recalculates totals (`Total Contacts`, `Total Pipeline Value`, `Deals Won`, etc.) directly from that single source of truth via `computeDashboardMetrics(state)`.

---

## Part 3: File-by-File Map

| Path | Role |
| --- | --- |
| `src/types/crm.ts` | TypeScript shapes for `Company`, `Contact`, `Deal`, `Activity`, `CRMState`, and valid stages/types. |
| `src/lib/seed-data.ts` | Realistic UK B2B demo dataset (5 companies, 7 contacts, 6 deals, 6 activities) + `createSeedState()`. |
| `src/lib/crm-logic.ts` | **The brain.** All pure CRUD functions, all 10 business rule checks, Dashboard metric calculations, and `sanitizeState()`. |
| `src/lib/storage.ts` | Reads/writes `CRMState` in `localStorage` and safely recovers if stored JSON is broken. |
| `src/lib/bug-lab.ts` | Optional controlled fault flags (all OFF by default), `?bug=...` URL param parser, and the live 11-property invariant evaluator used by `/bombadil`. |
| `src/context/crm-context.tsx` | Connects `crm-logic.ts` + `storage.ts` to React. Uses a `stateRef` so rapid clicks never read stale state, and syncs across browser tabs. |
| `src/context/toast-context.tsx` | Notification queue (capped at 4 toasts, auto-dismissing after 4.2s, each tagged with `data-toast-id`). |
| `src/components/layout/app-shell.tsx` | Responsive sidebar navigation, live count badges, mobile drawer, and **Reset demo data** confirmation dialog. The shell is skipped on `/`, which renders as a standalone landing page. |
| `src/components/ui/*` | Reusable `Modal`, `ConfirmDialog`, `StageBadge`, `ActivityTypeBadge`, and `PageLoadingSkeleton`. |
| `src/app/*/page.tsx` | The landing page (`/`), the 5 CRM sections (`/dashboard`, `/contacts`, `/companies`, `/deals`, `/activities`), and the interactive walkthrough (`/bombadil`). |
| `bombadil/minicrm.spec.ts` | **The real Antithesis Bombadil specification** — extractors, 18 temporal properties, resource leak checks, viewport checks, and weighted action generators. |
| `bombadil/bombadil-extras.d.ts` | TypeScript ambient declarations for `@antithesishq/bombadil/browser/extras/resources`. |

---

## Part 4: Trace of One User Click

Let's follow what happens when you change a deal's stage from **Negotiation** to **Won** on `/deals`:

1. You pick `"Won"` in `<select data-testid="deal-stage-select-deal-1">`.
2. `DealsPage` calls `setDealStage("deal-1", "Won")` from `useCRM()`.
3. `CRMProvider` reads the freshest state from `stateRef.current` (not a potentially stale React closure) and calls `changeDealStage(stateRef.current, "deal-1", "Won", bugFlagsRef.current)` in `src/lib/crm-logic.ts`.
4. `changeDealStage` verifies `"Won"` is in `DEAL_STAGES` and returns `{ ok: true, state: nextState, data: updatedDeal }`.
5. `CRMProvider.commit()` does three things synchronously:
   - Updates `stateRef.current = nextState` (so another click 5ms later sees `"Won"`).
   - Writes `nextState` to `localStorage` (so refreshing immediately keeps `"Won"`).
   - Calls `setState(nextState)` to re-render the UI.
6. `metrics` (`useMemo(() => computeDashboardMetrics(state, bugFlags))`) recomputes automatically:
   - `Total Pipeline Value` drops by `£48,000` (since open pipeline counts Lead–Negotiation).
   - `Deals Won` increments from `1` to `2` (and won value rises by `£48,000`).
7. `ToastProvider` displays `"Moved \"Northstar Enterprise Expansion\" to Won"` and schedules its removal after 4.2s.

---

## Part 5: How Bombadil Connects to MiniCRM

```text
┌────────────────────────────────────────────────────────┐
│  bombadil browser test http://localhost:3000           │
│                        bombadil/minicrm.spec.ts        │
└───────────────┬───────────────────────────────┬────────┘
                │ Drives real Chromium          │ Reads every state via
                │ (CDP: clicks, typing,         │ extract(state => ...)
                │  Escape, SetViewport,         │  • DOM [data-testid=...]
                │  Back, Reload, custom actions)│  • window.localStorage
                ▼                               │  • Chrome Perf metrics
┌───────────────────────────────────────────────┴────────┐
│  MiniCRM running in Chromium                           │
│  • Stable data-testid hooks on every control & KPI     │
│  • Optional ?bug=<bugId> activates a single Bug Lab    │
│    fault so you can prove Bombadil catches it          │
└───────────────────────────────┬────────────────────────┘
                                │ After EVERY action
                                ▼
┌────────────────────────────────────────────────────────┐
│  18 Properties Checked Continuously                    │
│  • 4 Browser safety defaults (console/HTTP/exceptions) │
│  • 10 CRM business invariants (emails, links, values)  │
│  • 2 Resource leak checks (listeners, JS heap)         │
│  • 2 UI & temporal guarantees (layout, modals, toasts) │
└────────────────────────────────────────────────────────┘
```

### Why `data-testid` Matters So Much
Notice that `bombadil/minicrm.spec.ts` looks up elements like `[data-testid="dashboard-pipeline-value"]` and `[data-testid="deal-stage-select-deal-1"]` instead of fragile CSS classes like `.text-2xl.font-semibold`. That means you can redesign the styling completely without breaking your properties, and Bombadil's element fingerprints remain crystal clear in traces and reports.

### Why `Bug Lab` Uses Query Parameters (`?bug=...`)
All 9 deliberate bugs in `src/lib/bug-lab.ts` start **OFF**, so the app is clean by default.
To watch Bombadil catch any specific bug without editing source code, you can either:
- Toggle it in the UI at `http://localhost:3000/bombadil` and click **Run Autonomous Explorer**, OR
- Pass `?bug=<bugId>` directly in the URL when launching the real Bombadil CLI (and `bombadil/minicrm.spec.ts` filters out clicking the Bug Lab switches during normal exploration so clean runs stay clean!).

---

## Part 6: Fun 2-Minute Experiments to Try

1. **Watch Bombadil in a visible browser window (clean run):**
   ```bash
   npm run dev
   # In a second terminal:
   npm run test:bombadil:headed
   ```
   Sit back and watch Chrome click, type, resize to phone width, press Escape, and verify all 18 properties live!

2. **Watch Bombadil catch an async double-submit race:**
   ```bash
   npx bombadil browser test --headless --time-limit=15s --exit-on-violation \
     --output-path bombadil-out --output-path-overwrite \
     "http://localhost:3000/deals?bug=doubleSubmitDeals" \
     bombadil/minicrm.spec.ts
   npm run test:bombadil:inspect
   ```

3. **Watch Bombadil catch an event-listener memory leak:**
   ```bash
   npx bombadil browser test --headless --time-limit=15s --exit-on-violation \
     --output-path bombadil-out --output-path-overwrite \
     "http://localhost:3000/contacts?bug=leakModalKeyListener" \
     bombadil/minicrm.spec.ts
   npm run test:bombadil:inspect
   ```
   Open the inspector and look at the `js_event_listeners` graph climbing sharply!

4. **Catch a multi-step bug and shrink it down:**
   ```bash
   npx bombadil browser test --headless --time-limit=25s --exit-on-violation \
     --output-path bombadil-out --output-path-overwrite \
     "http://localhost:3000/deals?bug=reopenWonDealInvalidStage" \
     bombadil/minicrm.spec.ts
   npm run test:bombadil:shrink
   ```
   Watch Bombadil take a noisy multi-second trace and automatically binary-search it down to the shortest sequence that breaks `onlyValidDealStages`!
