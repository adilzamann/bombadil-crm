# MiniCRM — Bombadil Testing Playground

A small, beginner-friendly CRM built with **Next.js (App Router), TypeScript, Tailwind CSS, and Lucide icons**, designed as a clean browser-based target for exploring **Antithesis Bombadil** property-based testing.

**Live demo:** [https://bomb.adil.gg/](https://bomb.adil.gg/)

All data is stored in `localStorage` under `minicrm_state_v1` with realistic seeded UK B2B demo data so you can explore state transitions immediately without setting up a backend or authentication.

---

## 1. Getting Started

### Prerequisites

- Node.js 18+ (tested on Node 23)
- npm

### Install and Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. The landing page explains what the app does and links into the CRM; the dashboard lives at [http://localhost:3000/dashboard](http://localhost:3000/dashboard).

### Useful Scripts

- `npm run dev` — Start the Next.js development server
- `npm run build` — Create a production build
- `npm run start` — Serve the production build
- `npm run typecheck` — Run TypeScript type checking (`tsc --noEmit`)
- `npm run test:bombadil` — Run Antithesis Bombadil headless against `http://localhost:3000` using `bombadil/minicrm.spec.ts`
- `npm run test:bombadil:headed` — Watch Bombadil autonomously explore MiniCRM in a visible Chromium window
- `npm run test:bombadil:inspect` — Open the Bombadil trace & screenshot inspector for `bombadil-out`
- `npm run test:bombadil:reproduce` — Replay the last recorded Bombadil run

### Docker

The repo ships a multi-stage `Dockerfile` that builds a Next.js standalone server (Node 22 Alpine, runs as a non-root user, listens on port `3000`, includes a healthcheck).

```bash
docker build -t minicrm-bombadil .
docker run --rm -p 3000:3000 minicrm-bombadil
```

To deploy on Coolify, create a new resource from this Git repository and set:

- **Build Pack**: `Dockerfile`
- **Ports Exposes**: `3000`
- **Domain**: `https://bomb.adil.gg`

The current deployment is live at [https://bomb.adil.gg/](https://bomb.adil.gg/).

No environment variables or volumes are required: all data lives in the browser's `localStorage`. To point the Bombadil CLI at the deployed app, replace `http://localhost:3000` in the `test:bombadil*` scripts with `https://bomb.adil.gg`.

### Interactive In-App Bombadil Lab (`/bombadil`)

Open **Bombadil Lab** in the sidebar (`http://localhost:3000/bombadil`) for a guided walkthrough:

1. Learn how Bombadil's `extract`, `always`, `eventually`, and autonomous action generators work.
2. Toggle any of 9 deliberate bugs ON/OFF in the **Controlled Bug Lab** (all start OFF by default).
3. Run the **Live Autonomous Explorer** directly in the browser to watch randomized actions + real-time evaluation of all 11 invariants.
4. Copy and run the real Bombadil CLI commands against `bombadil/minicrm.spec.ts` — including passing `?bug=<bugId>` (for example, `http://localhost:3000/deals?bug=allowNegativeDealValue`) to watch real Bombadil catch an injected bug in seconds!

To restore the original seeded dataset at any time, click **Reset demo data** (`data-testid="reset-demo-data-button"`) in the sidebar.

Whenever an invariant fails while you are browsing the CRM, the sidebar shows a live **Violations** panel (and a red badge on **Bombadil Lab**) naming each failing property. Click a violation to jump to the lab and inspect it.

---

## 2. Project Structure

```text
src/
├── app/
│   ├── layout.tsx              # Providers + CRM shell (sidebar hidden on /)
│   ├── page.tsx                # Landing page (overview + entry into the CRM)
│   ├── dashboard/page.tsx      # Dashboard (live metrics + recent activity)
│   ├── bombadil/page.tsx       # In-app Bombadil Lab walkthrough & live explorer
│   ├── contacts/page.tsx       # Contacts CRUD, search, company filter, detail view
│   ├── companies/page.tsx      # Companies CRUD, associated contacts & deals
│   ├── deals/page.tsx          # Deals CRUD, inline stage changes, stage filter
│   └── activities/page.tsx     # Activities CRUD, completion toggle, filters
├── components/
│   ├── layout/app-shell.tsx    # Responsive sidebar + Reset demo data dialog
│   ├── contacts/               # Contact create/edit & detail modals
│   ├── companies/              # Company create/edit & detail modals
│   ├── deals/                  # Deal create/edit modal
│   ├── activities/             # Activity create modal
│   └── ui/                     # Modal, ConfirmDialog, Badges, LoadingSkeleton
├── context/
│   ├── crm-context.tsx         # Centralized state + synchronous localStorage sync
│   └── toast-context.tsx       # Accessible toast notifications
├── lib/
│   ├── crm-logic.ts            # Pure state transitions, validations, and selectors
│   ├── seed-data.ts            # Deterministic initial demo dataset
│   └── storage.ts              # Safe localStorage load/save & corruption recovery
└── types/
    └── crm.ts                  # Entity interfaces and stage/type constants
```

---

## 3. Data Model

The entire application state lives in a single normalized `CRMState` object:

```ts
interface CRMState {
  companies: Company[];
  contacts: Contact[];
  deals: Deal[];
  activities: Activity[];
}
```

### Entities and Relationships

| Entity | Key Fields | Relationships |
| --- | --- | --- |
| **Company** | `id`, `name`, `website`, `industry`, `employeeCount`, `notes`, `createdAt` | Referenced by `Contact.companyId` and `Deal.companyId` |
| **Contact** | `id`, `firstName`, `lastName`, `email` (unique), `phone`, `companyId`, `jobTitle`, `notes`, `createdAt` | Optional `companyId -> Company.id` |
| **Deal** | `id`, `name`, `companyId`, `contactId`, `value` (£), `stage`, `expectedCloseDate`, `createdAt` | Required `companyId -> Company.id`; optional `contactId -> Contact.id` (must belong to same company) |
| **Activity** | `id`, `type`, `title`, `description`, `contactId`, `dealId`, `completed`, `completedAt`, `createdAt` | Optional `contactId -> Contact.id`, optional `dealId -> Deal.id` |

### Derived Data

Dashboard metrics are **never stored** in state or `localStorage`. They are computed on demand from `CRMState` by `computeDashboardMetrics()` in `src/lib/crm-logic.ts`:

- **Total Contacts**: `state.contacts.length`
- **Total Companies**: `state.companies.length`
- **Total Deals**: `state.deals.length`
- **Total Pipeline Value**: Sum of `deal.value` for open stages (`Lead`, `Qualified`, `Proposal`, `Negotiation`)
- **Deals Won / Lost**: Count and sum of `deal.value` for `Won` and `Lost` stages
- **Recent Activity**: Up to 6 most recent activities sorted by `createdAt` descending

---

## 4. Business Invariants Implemented

All mutations go through pure functions in `src/lib/crm-logic.ts`, enforcing 10 core invariants:

1. **Unique contact emails**: Case-insensitive uniqueness check (`normalizeEmail`) on contact creation and update.
2. **Valid contact company reference**: Every contact's `companyId` is either `null` or points to an existing `Company`.
3. **Required valid deal company reference**: Every deal must have a `companyId` pointing to an existing `Company`.
4. **Deal contact belongs to deal's company**: If a deal has a `contactId`, that contact must exist and have `contact.companyId === deal.companyId`. If a contact later changes companies (or is unlinked), any deals from the previous company that referenced that contact have their `contactId` automatically cleared to `null`.
5. **Non-negative deal values**: `deal.value` must be a finite number `>= 0`.
6. **Valid deal stages only**: `deal.stage` must be one of `Lead`, `Qualified`, `Proposal`, `Negotiation`, `Won`, or `Lost`.
7. **No orphaned contacts or deals on company deletion**: Deleting a company is blocked while any contact or deal still references it. Users can inspect and unlink contacts from the company detail view before deleting.
8. **Consistent dashboard totals**: All dashboard cards and stage breakdowns are derived directly from the current entity arrays.
9. **Activity completion is side-effect free**: Toggling an activity's completed status never modifies or deletes its associated contact or deal.
10. **Clean demo data reset**: Resetting replaces state and `localStorage` with a fresh deep clone of `INITIAL_SEED_DATA`.

Additionally, `loadCRMState()` runs `sanitizeState()` so malformed or manually tampered `localStorage` data recovers cleanly instead of crashing the UI.

---

## 5. Bombadil Testing Conventions

Important interactive controls and readouts expose stable `data-testid` attributes and semantic labels:

- **Navigation**: `nav-dashboard`, `nav-contacts`, `nav-companies`, `nav-deals`, `nav-activities`, `reset-demo-data-button`
- **Dashboard**: `dashboard-total-contacts`, `dashboard-total-companies`, `dashboard-total-deals`, `dashboard-pipeline-value`, `dashboard-deals-won`, `dashboard-deals-lost`, `dashboard-recent-activity`
- **Contacts**: `contact-create-button`, `contact-search-input`, `contact-company-filter`, `contact-row-{id}`, `contact-view-button-{id}`, `contact-edit-button-{id}`, `contact-delete-button-{id}`
- **Companies**: `company-create-button`, `company-search-input`, `company-row-{id}`, `company-view-button-{id}`, `company-edit-button-{id}`, `company-delete-button-{id}`, `company-unlink-contact-{id}`
- **Deals**: `deal-create-button`, `deal-search-input`, `deal-stage-filter`, `deal-row-{id}`, `deal-stage-select-{id}`, `deal-value-{id}`, `deal-edit-button-{id}`, `deal-delete-button-{id}`
- **Activities**: `activity-create-button`, `activity-type-filter`, `activity-status-filter`, `activity-row-{id}`, `activity-complete-button-{id}`, `activity-delete-button-{id}`
- **Dialogs & Toasts**: `confirm-dialog`, `confirm-dialog-confirm`, `confirm-dialog-cancel`, `toast-success`, `toast-error`, `toast-info`

---

## 6. Suggested Deliberate Bugs for Bombadil Experiments

Because all state rules live in `src/lib/crm-logic.ts` and `src/context/crm-context.tsx`, you can introduce small, targeted faults later to verify whether Bombadil catches them:

1. **Case-sensitive email uniqueness bug** (`createContact` / `updateContact` in `src/lib/crm-logic.ts`):
   Compare `c.email === email` instead of `normalizeEmail(c.email) === normalized`. Bombadil can test if `"Hannah.Patel@..."` duplicates `"hannah.patel@..."`.
2. **Stale deal contact after moving a contact to a new company** (`updateContact` in `src/lib/crm-logic.ts`):
   Remove the `nextDeals` cleanup loop when a contact's `companyId` changes. A deal will now silently violate Invariant #4 (contact belongs to a different company than the deal).
3. **Orphaned contacts/deals on company deletion** (`deleteCompany` in `src/lib/crm-logic.ts` + `CompaniesPage`):
   Skip checking `contacts.length > 0` or `deals.length > 0` before removing a company, leaving dangling `companyId` references.
4. **Negative deal value acceptance** (`createDeal` / `updateDeal` in `src/lib/crm-logic.ts`):
   Remove the `input.value < 0` check and `min={0}` attribute, allowing negative deal values to reduce total pipeline value below zero.
5. **Pipeline metric double-counting or stale cache** (`computeDashboardMetrics` in `src/lib/crm-logic.ts`):
   Include `Lost` deals in `totalPipelineValue`, or omit `Negotiation` deals, and verify Bombadil detects the mismatch between `/deals` rows and `dashboard-pipeline-value`.
6. **Dropped localStorage persistence on rapid stage changes** (`commit` in `src/context/crm-context.tsx`):
   Save to `localStorage` inside a debounced timeout instead of synchronously, then have Bombadil refresh right after changing a deal stage.
7. **Unintended side effect on activity completion** (`toggleActivityCompleted` in `src/lib/crm-logic.ts`):
   Accidentally clear `dealId` on the activity or mutate the associated deal's stage when marking an activity complete (violating Invariant #9).
8. **Incomplete demo reset** (`resetDemoData` in `src/context/crm-context.tsx`):
   Reset React state without calling `saveCRMState(seeded)`, so refreshing the page resurrects deleted or edited records (violating Invariant #10).
9. **Double-submission duplicate creation** (`DealFormModal` / `ContactFormModal`):
   Simulate an async delay before closing the modal without disabling submit, allowing rapid double-clicks to create duplicate deals.
