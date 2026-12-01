import { always, eventually, next, now } from "@antithesishq/bombadil";
import { isAction } from "@antithesishq/bombadil/actions";
import {
  actions,
  extract,
  registerCustomAction,
  weighted,
  type ActionTemplate,
  type State,
} from "@antithesishq/bombadil/browser";
import {
  defaultActions,
  noConsoleErrors,
  noHttpErrorCodes,
  noUncaughtExceptions,
  noUnhandledPromiseRejections,
} from "@antithesishq/bombadil/browser/defaults";
import { noResourceLeak } from "@antithesishq/bombadil/browser/extras/resources";

// Re-export Bombadil's built-in browser safety checks
export {
  noConsoleErrors,
  noHttpErrorCodes,
  noUncaughtExceptions,
  noUnhandledPromiseRejections,
};

const STORAGE_KEY = "minicrm_state_v1";
const VALID_STAGES = [
  "Lead",
  "Qualified",
  "Proposal",
  "Negotiation",
  "Won",
  "Lost",
] as const;
const OPEN_STAGES = ["Lead", "Qualified", "Proposal", "Negotiation"] as const;

interface StoredCompany {
  id: string;
  name: string;
}

interface StoredContact {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  companyId: string | null;
}

interface StoredDeal {
  id: string;
  name: string;
  companyId: string;
  contactId: string | null;
  value: number;
  stage: string;
}

interface StoredActivity {
  id: string;
  title: string;
  contactId: string | null;
  dealId: string | null;
  completed: boolean;
}

interface StoredCRMState {
  companies: StoredCompany[];
  contacts: StoredContact[];
  deals: StoredDeal[];
  activities: StoredActivity[];
}

function readStoredState(state: State): StoredCRMState | null {
  try {
    const raw = state.window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredCRMState>;
    if (
      !Array.isArray(parsed.companies) ||
      !Array.isArray(parsed.contacts) ||
      !Array.isArray(parsed.deals) ||
      !Array.isArray(parsed.activities)
    ) {
      return null;
    }
    return parsed as StoredCRMState;
  } catch {
    return null;
  }
}

// ============================================================================
// State Extractors (evaluated in Chromium on every step)
// ============================================================================

const crmSnapshot = extract((state) => {
  const data = readStoredState(state);
  if (!data) {
    return null;
  }

  const companyIds = new Set(data.companies.map((c) => c.id));
  const contactsById = new Map(data.contacts.map((c) => [c.id, c]));
  const dealIds = new Set(data.deals.map((d) => d.id));

  // Invariant 1: Case-insensitive unique contact emails
  const seenEmails = new Set<string>();
  const duplicateEmails: string[] = [];
  for (const contact of data.contacts) {
    const norm = contact.email.trim().toLowerCase();
    if (seenEmails.has(norm)) {
      duplicateEmails.push(norm);
    } else {
      seenEmails.add(norm);
    }
  }

  // Invariant 2: Contacts reference an existing company or null
  const orphanedContactIds = data.contacts
    .filter((c) => c.companyId !== null && !companyIds.has(c.companyId))
    .map((c) => c.id);

  // Invariant 3: Deals reference an existing company
  const orphanedDealIds = data.deals
    .filter((d) => !companyIds.has(d.companyId))
    .map((d) => d.id);

  // Invariant 4: Deal contact (if present) belongs to deal's company
  const mismatchedDealContactIds = data.deals
    .filter((d) => {
      if (d.contactId === null) return false;
      const contact = contactsById.get(d.contactId);
      return !contact || contact.companyId !== d.companyId;
    })
    .map((d) => d.id);

  // Invariant 5: Deal values are finite and >= 0
  const negativeDealIds = data.deals
    .filter(
      (d) =>
        typeof d.value !== "number" || !Number.isFinite(d.value) || d.value < 0
    )
    .map((d) => d.id);

  // Invariant 6: Deal stages are valid
  const invalidStageDealIds = data.deals
    .filter((d) => !(VALID_STAGES as readonly string[]).includes(d.stage))
    .map((d) => d.id);

  // Invariant 7: Activities reference existing contacts/deals (or null)
  const orphanedActivityIds = data.activities
    .filter(
      (a) =>
        (a.contactId !== null && !contactsById.has(a.contactId)) ||
        (a.dealId !== null && !dealIds.has(a.dealId))
    )
    .map((a) => a.id);

  // Invariant 10: No duplicate deals from double-submit race conditions
  const seenDealKeys = new Set<string>();
  const duplicateDealKeys: string[] = [];
  for (const deal of data.deals) {
    const key = `${deal.companyId}::${deal.name.trim().toLowerCase()}::${deal.value}`;
    if (seenDealKeys.has(key)) {
      duplicateDealKeys.push(key);
    } else {
      seenDealKeys.add(key);
    }
  }

  // True derived metrics for Invariant 8
  const expectedOpenPipeline = data.deals
    .filter((d) => (OPEN_STAGES as readonly string[]).includes(d.stage))
    .reduce((sum, d) => sum + (Number.isFinite(d.value) ? d.value : 0), 0);
  const expectedWonCount = data.deals.filter((d) => d.stage === "Won").length;
  const expectedLostCount = data.deals.filter((d) => d.stage === "Lost").length;

  return {
    duplicateEmails,
    orphanedContactIds,
    orphanedDealIds,
    mismatchedDealContactIds,
    negativeDealIds,
    invalidStageDealIds,
    orphanedActivityIds,
    duplicateDealKeys,
    totalContacts: data.contacts.length,
    totalCompanies: data.companies.length,
    totalDeals: data.deals.length,
    expectedOpenPipeline,
    expectedWonCount,
    expectedLostCount,
    activityCompletionSignature: data.activities
      .map((a) => `${a.id}:${a.completed ? 1 : 0}`)
      .sort()
      .join("|"),
    activityIdsSignature: data.activities
      .map((a) => a.id)
      .sort()
      .join("|"),
    dealsSignature: data.deals
      .map(
        (d) => `${d.id}:${d.stage}:${d.value}:${d.companyId}:${d.contactId ?? ""}`
      )
      .sort()
      .join("|"),
    contactsSignature: data.contacts
      .map((c) => `${c.id}:${c.email}:${c.companyId ?? ""}`)
      .sort()
      .join("|"),
  };
});

const dashboardDom = extract((state) => {
  const totalContactsEl = state.document.querySelector(
    '[data-testid="dashboard-total-contacts"]'
  );
  if (!totalContactsEl) {
    return null;
  }

  const parseIntText = (selector: string): number | null => {
    const raw = state.document.querySelector(selector)?.textContent ?? "";
    const cleaned = raw.replace(/[^0-9-]/g, "");
    if (!cleaned) return null;
    const parsed = Number.parseInt(cleaned, 10);
    return Number.isNaN(parsed) ? null : parsed;
  };

  return {
    totalContacts: parseIntText('[data-testid="dashboard-total-contacts"]'),
    totalCompanies: parseIntText('[data-testid="dashboard-total-companies"]'),
    totalDeals: parseIntText('[data-testid="dashboard-total-deals"]'),
    pipelineValue: parseIntText('[data-testid="dashboard-pipeline-value"]'),
    dealsWon: parseIntText('[data-testid="dashboard-deals-won"]'),
    dealsLost: parseIntText('[data-testid="dashboard-deals-lost"]'),
  };
});

const visibleToastIds = extract((state) => {
  const nodes = state.document.querySelectorAll("[data-toast-id]");
  return Array.from(nodes)
    .map((n) => n.getAttribute("data-toast-id") ?? "")
    .filter(Boolean);
});

const activeToastCount = extract((state) => {
  return state.document.querySelectorAll(
    '[data-testid="toast-success"], [data-testid="toast-error"], [data-testid="toast-info"]'
  ).length;
});

const openModalCount = extract((state) => {
  return state.document.querySelectorAll('[role="dialog"]').length;
});

const horizontalOverflowPx = extract((state) => {
  const root = state.document.documentElement;
  if (!root) return 0;
  return Math.max(0, root.scrollWidth - state.window.innerWidth);
});

// Contextful guarantee extractors (Manual Section 3.7.4)
const contactDraftName = extract((state) => {
  const input = state.document.querySelector(
    '[data-testid="contact-first-name-input"]'
  ) as HTMLInputElement | null;
  return input?.value?.trim() ?? "";
});

const toastTextCombined = extract((state) => {
  const nodes = state.document.querySelectorAll(
    '[data-testid="toast-success"], [data-testid="toast-error"], [data-testid="toast-info"]'
  );
  return Array.from(nodes)
    .map((n) => n.textContent ?? "")
    .join(" | ");
});

const currentPath = extract((state) => state.window.location.pathname);

// ============================================================================
// Core Business Invariants (1–10)
// ============================================================================

/** Invariant 1: Contact emails must be unique (case-insensitive). */
export const uniqueContactEmails = always(() => {
  const s = crmSnapshot.current;
  return !s || s.duplicateEmails.length === 0;
});

/** Invariant 2: Every contact references an existing company or null. */
export const contactsReferenceValidCompany = always(() => {
  const s = crmSnapshot.current;
  return !s || s.orphanedContactIds.length === 0;
});

/** Invariant 3: Every deal references an existing company. */
export const dealsReferenceValidCompany = always(() => {
  const s = crmSnapshot.current;
  return !s || s.orphanedDealIds.length === 0;
});

/** Invariant 4: A deal's contact (if present) belongs to the same company. */
export const dealContactMatchesCompany = always(() => {
  const s = crmSnapshot.current;
  return !s || s.mismatchedDealContactIds.length === 0;
});

/** Invariant 5: Deal values cannot be negative. */
export const noNegativeDealValues = always(() => {
  const s = crmSnapshot.current;
  return !s || s.negativeDealIds.length === 0;
});

/** Invariant 6: Deal stages must always be valid. */
export const onlyValidDealStages = always(() => {
  const s = crmSnapshot.current;
  return !s || s.invalidStageDealIds.length === 0;
});

/** Invariant 7: No orphaned references on activities either. */
export const noOrphanedActivityReferences = always(() => {
  const s = crmSnapshot.current;
  return !s || s.orphanedActivityIds.length === 0;
});

/** Invariant 8: Rendered Dashboard KPIs always match underlying state. */
export const dashboardTotalsMatchState = always(() => {
  const s = crmSnapshot.current;
  const d = dashboardDom.current;
  if (!s || !d) return true;
  return (
    d.totalContacts === s.totalContacts &&
    d.totalCompanies === s.totalCompanies &&
    d.totalDeals === s.totalDeals &&
    d.pipelineValue === s.expectedOpenPipeline &&
    d.dealsWon === s.expectedWonCount &&
    d.dealsLost === s.expectedLostCount
  );
});

/** Invariant 9: Toggling activity completion never modifies linked contacts or deals. */
export const activityToggleDoesNotMutateLinkedRecords = always(() => {
  const before = crmSnapshot.current;
  if (!before) return true;

  return next(() => {
    const after = crmSnapshot.current;
    if (!after) return true;

    const sameActivityIds =
      before.activityIdsSignature === after.activityIdsSignature;
    const completionChanged =
      before.activityCompletionSignature !== after.activityCompletionSignature;

    if (sameActivityIds && completionChanged) {
      return (
        before.dealsSignature === after.dealsSignature &&
        before.contactsSignature === after.contactsSignature
      );
    }
    return true;
  });
});

/** Invariant 10: Rapid double-clicks must never create duplicate deals. */
export const noDuplicateDeals = always(() => {
  const s = crmSnapshot.current;
  return !s || s.duplicateDealKeys.length === 0;
});

// ============================================================================
// Advanced Bombadil Properties (Leaks, Layout, Bounds, Contextful Guarantees)
// ============================================================================

/** Resource leak detection: catches uncleaned window listeners on Modal close. */
export const noEventListenerLeak = noResourceLeak({
  metric: "js_event_listeners",
  growthLimit: 5000,
  windowMillis: 10_000,
});

/** Resource leak detection: catches runaway JS heap growth (>50 MB in 10s). */
export const noHeapLeak = noResourceLeak({
  metric: "js_heap_used",
  growthLimit: 50 * 1024 * 1024,
  windowMillis: 10_000,
});

/** Responsive layout invariant: no horizontal page overflow across viewports. */
export const noHorizontalOverflow = always(
  () => horizontalOverflowPx.current <= 2
);

/** UI safety invariant: modals never stack on top of each other. */
export const atMostOneOpenModal = always(() => openModalCount.current <= 1);

/** Sliding bound (Manual Section 3.7.1): toast queue stays bounded at <= 4. */
export const boundedToastQueue = always(() => activeToastCount.current <= 4);

/**
 * Contextful liveness guarantee: every individual toast notification disappears
 * within 6 seconds, even while new toasts keep arriving.
 */
export const eachToastEventuallyDisappears = always(() => {
  const oldestId = visibleToastIds.current[0] ?? null;
  return now(() => oldestId !== null).implies(
    eventually(
      () => oldestId !== null && !visibleToastIds.current.includes(oldestId)
    ).within(6, "seconds")
  );
});

/**
 * Contextful guarantee (Manual Section 3.7.4):
 * When a new contact is created with a non-empty first name, the toast feedback
 * eventually mentions that contact's first name.
 */
export const createdContactShowsNamedToast = always(() => {
  const entered = contactDraftName.current;
  const beforeContacts = crmSnapshot.current?.totalContacts ?? 0;

  return now(() => entered.length >= 3)
    .and(next(() => (crmSnapshot.current?.totalContacts ?? 0) > beforeContacts))
    .implies(
      eventually(() => toastTextCombined.current.includes(entered)).within(
        3,
        "seconds"
      )
    );
});

// ============================================================================
// React-Safe Custom CRM Actions
// ============================================================================

const navigateToNav = registerCustomAction(
  "navigateToNav",
  async (document, _window, testId: string) => {
    const link = document.querySelector(
      `[data-testid="${testId}"]`
    ) as HTMLElement | null;
    link?.click();
  }
);

/** Landing page → CRM hand-off: the primary call to action must work. */
const enterCrmFromLanding = registerCustomAction(
  "enterCrmFromLanding",
  async (document, window) => {
    if (window.location.pathname !== "/") return;
    const link = document.querySelector(
      '[data-testid="landing-enter-crm"]'
    ) as HTMLElement | null;
    link?.click();
  }
);

const submitContactScenario = registerCustomAction(
  "submitContactScenario",
  async (document, window, mode: string) => {
    const setVal = (el: HTMLInputElement, value: string) => {
      const descriptor = Object.getOwnPropertyDescriptor(
        Object.getPrototypeOf(el),
        "value"
      );
      if (descriptor?.set) {
        descriptor.set.call(el, value);
      } else {
        el.value = value;
      }
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    };

    if (document.querySelector('[role="dialog"]')) return;
    const openBtn = document.querySelector(
      '[data-testid="contact-create-button"]'
    ) as HTMLButtonElement | null;
    if (!openBtn) return;
    openBtn.click();
    await new Promise((r) => window.setTimeout(r, 70));

    const firstName = document.querySelector(
      '[data-testid="contact-first-name-input"]'
    ) as HTMLInputElement | null;
    const lastName = document.querySelector(
      '[data-testid="contact-last-name-input"]'
    ) as HTMLInputElement | null;
    const email = document.querySelector(
      '[data-testid="contact-email-input"]'
    ) as HTMLInputElement | null;
    const submit = document.querySelector(
      '[data-testid="contact-form-submit"]'
    ) as HTMLButtonElement | null;

    if (!firstName || !lastName || !email || !submit) return;

    setVal(firstName, "Bombadil");
    setVal(lastName, mode === "dup-upper" ? "Duplicate" : "Explorer");
    setVal(
      email,
      mode === "dup-upper"
        ? "HANNAH.PATEL@northstaranalytics.co.uk"
        : `explorer.${Date.now()}@example.co.uk`
    );
    await new Promise((r) => window.setTimeout(r, 40));
    submit.click();
  }
);

const openAndCloseContactModal = registerCustomAction(
  "openAndCloseContactModal",
  async (document, window) => {
    if (document.querySelector('[role="dialog"]')) return;
    const openBtn = document.querySelector(
      '[data-testid="contact-create-button"]'
    ) as HTMLButtonElement | null;
    if (!openBtn) return;
    openBtn.click();
    await new Promise((r) => window.setTimeout(r, 50));
    const closeBtn = document.querySelector(
      '[data-testid="contact-form-modal-close"]'
    ) as HTMLButtonElement | null;
    closeBtn?.click();
  }
);

const submitDealScenario = registerCustomAction(
  "submitDealScenario",
  async (document, window, valueStr: string, rapidDoubleSubmit: boolean) => {
    const setVal = (el: HTMLInputElement, value: string) => {
      const descriptor = Object.getOwnPropertyDescriptor(
        Object.getPrototypeOf(el),
        "value"
      );
      if (descriptor?.set) {
        descriptor.set.call(el, value);
      } else {
        el.value = value;
      }
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    };

    if (document.querySelector('[role="dialog"]')) return;
    const openBtn = document.querySelector(
      '[data-testid="deal-create-button"]'
    ) as HTMLButtonElement | null;
    if (!openBtn) return;
    openBtn.click();
    await new Promise((r) => window.setTimeout(r, 70));

    const name = document.querySelector(
      '[data-testid="deal-name-input"]'
    ) as HTMLInputElement | null;
    const valueInput = document.querySelector(
      '[data-testid="deal-value-input"]'
    ) as HTMLInputElement | null;
    const submit = document.querySelector(
      '[data-testid="deal-form-submit"]'
    ) as HTMLButtonElement | null;

    if (!name || !valueInput || !submit) return;

    const uniqueTag = `${Date.now().toString(36)}-${Math.floor(Math.random() * 999)}`;
    setVal(
      name,
      Number(valueStr) < 0
        ? `Negative Deal ${uniqueTag}`
        : `Bombadil Deal ${uniqueTag}`
    );
    setVal(valueInput, valueStr);
    await new Promise((r) => window.setTimeout(r, 40));

    submit.click();
    if (rapidDoubleSubmit) {
      await new Promise((r) => window.setTimeout(r, 45));
      submit.click();
    }
  }
);

const moveFirstDealStage = registerCustomAction(
  "moveFirstDealStage",
  async (document, _window, nextStage: string) => {
    const select = document.querySelector(
      '[data-testid^="deal-stage-select-"]'
    ) as HTMLSelectElement | null;
    if (!select) return;
    const descriptor = Object.getOwnPropertyDescriptor(
      Object.getPrototypeOf(select),
      "value"
    );
    if (descriptor?.set) {
      descriptor.set.call(select, nextStage);
    } else {
      select.value = nextStage;
    }
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }
);

const toggleFirstActivity = registerCustomAction(
  "toggleFirstActivity",
  async (document) => {
    const btn = document.querySelector(
      '[data-testid^="activity-complete-button-"]'
    ) as HTMLButtonElement | null;
    btn?.click();
  }
);

const tryDeleteFirstCompany = registerCustomAction(
  "tryDeleteFirstCompany",
  async (document, window) => {
    if (document.querySelector('[role="dialog"]')) return;
    const btn = document.querySelector(
      '[data-testid^="company-delete-button-"]'
    ) as HTMLButtonElement | null;
    if (!btn) return;
    btn.click();
    await new Promise((r) => window.setTimeout(r, 70));
    const confirm = document.querySelector(
      '[data-testid="confirm-dialog-confirm"]'
    ) as HTMLButtonElement | null;
    if (confirm && !confirm.disabled) {
      confirm.click();
    } else {
      const cancel = document.querySelector(
        '[data-testid="confirm-dialog-cancel"]'
      ) as HTMLButtonElement | null;
      cancel?.click();
    }
  }
);

const unlinkContactFromFirstCompany = registerCustomAction(
  "unlinkContactFromFirstCompany",
  async (document, window) => {
    if (document.querySelector('[role="dialog"]')) return;
    const viewBtn = document.querySelector(
      '[data-testid^="company-view-button-"]'
    ) as HTMLButtonElement | null;
    if (!viewBtn) return;
    viewBtn.click();
    await new Promise((r) => window.setTimeout(r, 70));
    const unlinkBtn = document.querySelector(
      '[data-testid^="company-unlink-contact-"]'
    ) as HTMLButtonElement | null;
    unlinkBtn?.click();
    await new Promise((r) => window.setTimeout(r, 50));
    const closeBtn = document.querySelector(
      '[data-testid="company-detail-modal-close"]'
    ) as HTMLButtonElement | null;
    closeBtn?.click();
  }
);

// ============================================================================
// Composed Action Generators (.filter, .when, SetViewport, PressKey, weighted)
// ============================================================================

// Keep Bombadil focused on CRM pages and never let random clicks flip Bug Lab switches
const safeDefaultActions = defaultActions.filter((action) => {
  if (isAction(action, "Click") || isAction(action, "DoubleClick")) {
    const testId =
      "Click" in action
        ? action.Click.fingerprint.testId
        : action.DoubleClick.fingerprint.testId;
    if (
      testId &&
      (testId.startsWith("bug-toggle-") ||
        testId.startsWith("sidebar-violation") ||
        testId === "nav-bombadil" ||
        testId === "landing-open-lab" ||
        testId === "landing-github-link" ||
        testId === "bombadil-run-explorer")
    ) {
      return false;
    }
  }
  return true;
});

const crmNavigationActions = actions(() => [
  enterCrmFromLanding(),
  navigateToNav("nav-dashboard"),
  navigateToNav("nav-contacts"),
  navigateToNav("nav-companies"),
  navigateToNav("nav-deals"),
  navigateToNav("nav-activities"),
]);

const responsiveViewportActions = actions(() => [
  { SetViewport: { width: 375, height: 667 } },
  { SetViewport: { width: 768, height: 1024 } },
  { SetViewport: { width: 1280, height: 800 } },
]);

const escapeModalAction = actions(() => [{ PressKey: { code: 27 } }]).when(
  () => openModalCount.current > 0
);

const crmFocusedActions = actions(() => {
  const path = currentPath.current;
  const list: ActionTemplate[] = [];

  if (path.startsWith("/contacts")) {
    list.push(
      submitContactScenario("unique"),
      submitContactScenario("dup-upper"),
      openAndCloseContactModal()
    );
  } else if (path.startsWith("/deals")) {
    list.push(
      submitDealScenario("15000", false),
      submitDealScenario("22000", true), // probes async double-submit race!
      submitDealScenario("-500", false), // probes negative deal value!
      moveFirstDealStage("Lead"),
      moveFirstDealStage("Proposal"),
      moveFirstDealStage("Negotiation"),
      moveFirstDealStage("Won"),
      moveFirstDealStage("Lost")
    );
  } else if (path.startsWith("/companies")) {
    list.push(tryDeleteFirstCompany(), unlinkContactFromFirstCompany());
  } else if (path.startsWith("/activities")) {
    list.push(toggleFirstActivity());
  }

  return list;
});

export const crmActions = weighted([
  [4, safeDefaultActions],
  [3, crmNavigationActions],
  [6, crmFocusedActions],
  [1, responsiveViewportActions],
  [2, escapeModalAction],
]);
