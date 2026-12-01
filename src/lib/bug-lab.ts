import {
  DEAL_STAGES,
  OPEN_DEAL_STAGES,
  type CRMState,
  type DashboardMetrics,
} from "@/types/crm";

export type BugId =
  | "caseSensitiveEmail"
  | "staleContactOnCompanyChange"
  | "allowNegativeDealValue"
  | "allowOrphanCompanyDelete"
  | "corruptPipelineMetric"
  | "mutateDealOnActivityComplete"
  | "doubleSubmitDeals"
  | "leakModalKeyListener"
  | "reopenWonDealInvalidStage";

export type BugFlags = Record<BugId, boolean>;

export const DEFAULT_BUG_FLAGS: BugFlags = {
  caseSensitiveEmail: false,
  staleContactOnCompanyChange: false,
  allowNegativeDealValue: false,
  allowOrphanCompanyDelete: false,
  corruptPipelineMetric: false,
  mutateDealOnActivityComplete: false,
  doubleSubmitDeals: false,
  leakModalKeyListener: false,
  reopenWonDealInvalidStage: false,
};

export type BugCategory =
  | "Data Integrity"
  | "Async Race"
  | "Resource Leak"
  | "Multi-Step";

export interface BugCatalogItem {
  id: BugId;
  title: string;
  category: BugCategory;
  invariantNumber: number;
  invariantName: string;
  summary: string;
  howBombadilFindsIt: string;
  queryParam: string;
  cliPath: string;
}

export const BUG_CATALOG: readonly BugCatalogItem[] = [
  {
    id: "caseSensitiveEmail",
    title: "Case-sensitive contact email check",
    category: "Data Integrity",
    invariantNumber: 1,
    invariantName: "Unique contact emails",
    summary:
      "Checks exact string equality instead of lowercasing emails, letting uppercase variants create duplicates.",
    howBombadilFindsIt:
      "Submits an existing contact email in uppercase and catches uniqueContactEmails.",
    queryParam: "?bug=caseSensitiveEmail",
    cliPath: "/contacts?bug=caseSensitiveEmail",
  },
  {
    id: "staleContactOnCompanyChange",
    title: "Keep stale deal contact when moving companies",
    category: "Data Integrity",
    invariantNumber: 4,
    invariantName: "Deal contact belongs to same company",
    summary:
      "Skips clearing deal.contactId when a contact is reassigned to a different company or unlinked.",
    howBombadilFindsIt:
      "Unlinks or moves a deal's contact and catches dealContactMatchesCompany.",
    queryParam: "?bug=staleContactOnCompanyChange",
    cliPath: "/companies?bug=staleContactOnCompanyChange",
  },
  {
    id: "allowNegativeDealValue",
    title: "Accept negative deal values",
    category: "Data Integrity",
    invariantNumber: 5,
    invariantName: "Non-negative deal values",
    summary:
      "Removes the value >= 0 guard so negative deal amounts can be saved and distort pipeline totals.",
    howBombadilFindsIt:
      "Submits negative values into the deal form and catches noNegativeDealValues.",
    queryParam: "?bug=allowNegativeDealValue",
    cliPath: "/deals?bug=allowNegativeDealValue",
  },
  {
    id: "reopenWonDealInvalidStage",
    title: "Reopening a Won deal writes invalid stage",
    category: "Multi-Step",
    invariantNumber: 6,
    invariantName: "Only valid deal stages",
    summary:
      "Moving a deal from Won back to Lead accidentally writes stage \"Reopened\" instead of Lead. Great for testing bombadil browser shrink!",
    howBombadilFindsIt:
      "Moves a deal to Won, then moves it back to Lead, tripping onlyValidDealStages in a multi-step trace.",
    queryParam: "?bug=reopenWonDealInvalidStage",
    cliPath: "/deals?bug=reopenWonDealInvalidStage",
  },
  {
    id: "allowOrphanCompanyDelete",
    title: "Allow deleting companies with linked records",
    category: "Data Integrity",
    invariantNumber: 7,
    invariantName: "No orphaned contacts or deals",
    summary:
      "Bypasses the association guard when deleting a company, leaving contacts and deals pointing to a deleted companyId.",
    howBombadilFindsIt:
      "Deletes a company with linked records and catches broken references immediately.",
    queryParam: "?bug=allowOrphanCompanyDelete",
    cliPath: "/companies?bug=allowOrphanCompanyDelete",
  },
  {
    id: "corruptPipelineMetric",
    title: "Count Lost deals in Total Pipeline Value",
    category: "Data Integrity",
    invariantNumber: 8,
    invariantName: "Accurate dashboard totals",
    summary:
      "Accidentally adds Lost deal values into Total Pipeline Value instead of only open stages (Lead–Negotiation).",
    howBombadilFindsIt:
      "Compares rendered dashboard-pipeline-value KPI against true open-deal sum.",
    queryParam: "?bug=corruptPipelineMetric",
    cliPath: "/?bug=corruptPipelineMetric",
  },
  {
    id: "mutateDealOnActivityComplete",
    title: "Completing an activity marks linked deal as Won",
    category: "Data Integrity",
    invariantNumber: 9,
    invariantName: "Activity completion has no side effects",
    summary:
      "Completing an activity linked to a deal secretly mutates that deal's stage to Won.",
    howBombadilFindsIt:
      "Uses temporal now/next comparison across activity toggles to catch the hidden mutation.",
    queryParam: "?bug=mutateDealOnActivityComplete",
    cliPath: "/activities?bug=mutateDealOnActivityComplete",
  },
  {
    id: "doubleSubmitDeals",
    title: "Async double-submit race on Deal creation",
    category: "Async Race",
    invariantNumber: 10,
    invariantName: "No duplicate deals on rapid submit",
    summary:
      "Adds a 350ms async save delay without disabling the Create Deal button, so double-clicking creates duplicate deals.",
    howBombadilFindsIt:
      "Bombadil's rapid DoubleClick / fast clicks hit Submit twice before the modal closes, tripping noDuplicateDeals.",
    queryParam: "?bug=doubleSubmitDeals",
    cliPath: "/deals?bug=doubleSubmitDeals",
  },
  {
    id: "leakModalKeyListener",
    title: "Leak window event listeners on Modal close",
    category: "Resource Leak",
    invariantNumber: 11,
    invariantName: "No event listener leak (noResourceLeak)",
    summary:
      "Forgets to remove window keydown/resize listeners when modals close, growing Chrome's js_event_listeners counter.",
    howBombadilFindsIt:
      "Opening and closing modals repeatedly triggers Bombadil's built-in noResourceLeak({ metric: \"js_event_listeners\" }) property.",
    queryParam: "?bug=leakModalKeyListener",
    cliPath: "/contacts?bug=leakModalKeyListener",
  },
] as const;

export const BUG_STORAGE_KEY = "minicrm_bug_flags_v1";

export function isBugId(value: string): value is BugId {
  return value in DEFAULT_BUG_FLAGS;
}

export function loadBugFlags(): BugFlags {
  if (typeof window === "undefined") {
    return { ...DEFAULT_BUG_FLAGS };
  }

  let flags: BugFlags = { ...DEFAULT_BUG_FLAGS };

  try {
    const raw = window.localStorage.getItem(BUG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<BugFlags>;
      for (const key of Object.keys(DEFAULT_BUG_FLAGS) as BugId[]) {
        if (typeof parsed[key] === "boolean") {
          flags[key] = parsed[key]!;
        }
      }
    }
  } catch {
    flags = { ...DEFAULT_BUG_FLAGS };
  }

  // Allow URL query parameter ?bug=<bugId> or ?bug=none for reproducible Bombadil CLI runs
  try {
    const params = new URLSearchParams(window.location.search);
    const bugParam = params.get("bug");
    if (bugParam === "none") {
      flags = { ...DEFAULT_BUG_FLAGS };
      saveBugFlags(flags);
    } else if (bugParam) {
      const requested = bugParam.split(",").map((s) => s.trim());
      let changed = false;
      for (const item of requested) {
        if (isBugId(item)) {
          flags[item] = true;
          changed = true;
        }
      }
      if (changed) {
        saveBugFlags(flags);
      }
    }
  } catch {
    // Ignore malformed search params
  }

  return flags;
}

export function saveBugFlags(flags: BugFlags): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(BUG_STORAGE_KEY, JSON.stringify(flags));
  } catch {
    // Ignore storage errors
  }
}

export interface InvariantCheckResult {
  id: string;
  number: number;
  name: string;
  rule: string;
  passed: boolean;
  detail: string;
}

export function evaluateInvariants(
  state: CRMState,
  displayedMetrics: DashboardMetrics,
  options?: {
    sideEffectViolation?: string | null;
    leakedListenerCount?: number;
  }
): InvariantCheckResult[] {
  const companyIds = new Set(state.companies.map((c) => c.id));
  const contactsById = new Map(state.contacts.map((c) => [c.id, c]));
  const dealIds = new Set(state.deals.map((d) => d.id));

  // 1. Unique contact emails (case-insensitive)
  const emailCounts = new Map<string, string[]>();
  for (const contact of state.contacts) {
    const norm = contact.email.trim().toLowerCase();
    const list = emailCounts.get(norm) ?? [];
    list.push(contact.id);
    emailCounts.set(norm, list);
  }
  const duplicateEmails = [...emailCounts.entries()].filter(
    ([, ids]) => ids.length > 1
  );

  // 2. Contact company references valid company or null
  const orphanedContacts = state.contacts.filter(
    (c) => c.companyId !== null && !companyIds.has(c.companyId)
  );

  // 3. Deal company references existing company
  const orphanedDeals = state.deals.filter((d) => !companyIds.has(d.companyId));

  // 4. Deal's contact belongs to deal's company
  const mismatchedDealContacts = state.deals.filter((d) => {
    if (d.contactId === null) return false;
    const contact = contactsById.get(d.contactId);
    return !contact || contact.companyId !== d.companyId;
  });

  // 5. Deal values >= 0
  const negativeDeals = state.deals.filter(
    (d) => !Number.isFinite(d.value) || d.value < 0
  );

  // 6. Deal stages valid
  const invalidStageDeals = state.deals.filter(
    (d) => !(DEAL_STAGES as readonly string[]).includes(d.stage)
  );

  // 7. No orphaned references on contacts, deals, or activities
  const orphanedActivityLinks = state.activities.filter(
    (a) =>
      (a.contactId !== null && !contactsById.has(a.contactId)) ||
      (a.dealId !== null && !dealIds.has(a.dealId))
  );
  const totalOrphans =
    orphanedContacts.length + orphanedDeals.length + orphanedActivityLinks.length;

  // 8. Dashboard metrics match true underlying records
  const trueOpenPipeline = state.deals
    .filter((d) => OPEN_DEAL_STAGES.includes(d.stage))
    .reduce((sum, d) => sum + (Number.isFinite(d.value) ? d.value : 0), 0);
  const trueWonCount = state.deals.filter((d) => d.stage === "Won").length;
  const trueLostCount = state.deals.filter((d) => d.stage === "Lost").length;

  const metricsMatch =
    displayedMetrics.totalContacts === state.contacts.length &&
    displayedMetrics.totalCompanies === state.companies.length &&
    displayedMetrics.totalDeals === state.deals.length &&
    displayedMetrics.totalPipelineValue === trueOpenPipeline &&
    displayedMetrics.dealsWonCount === trueWonCount &&
    displayedMetrics.dealsLostCount === trueLostCount;

  // 9. Activity completion side-effect check (tracked per transition)
  const rule9Passed = !options?.sideEffectViolation;

  // 10. No duplicate deals created by double-submit races (same company + name + value)
  const dealSigCounts = new Map<string, string[]>();
  for (const deal of state.deals) {
    const sig = `${deal.companyId}::${deal.name.trim().toLowerCase()}::${deal.value}`;
    const list = dealSigCounts.get(sig) ?? [];
    list.push(deal.id);
    dealSigCounts.set(sig, list);
  }
  const duplicateDeals = [...dealSigCounts.entries()].filter(
    ([, ids]) => ids.length > 1
  );

  // 11. No leaked window event listeners
  const leakedListeners = options?.leakedListenerCount ?? 0;

  return [
    {
      id: "uniqueContactEmails",
      number: 1,
      name: "uniqueContactEmails",
      rule: "Contact emails must be unique (case-insensitive).",
      passed: duplicateEmails.length === 0,
      detail:
        duplicateEmails.length === 0
          ? `All ${state.contacts.length} contact emails are unique.`
          : `Duplicate email found: ${duplicateEmails
              .map(([email, ids]) => `"${email}" (${ids.join(", ")})`)
              .join("; ")}`,
    },
    {
      id: "contactsReferenceValidCompany",
      number: 2,
      name: "contactsReferenceValidCompany",
      rule: "Every contact must reference an existing company or null.",
      passed: orphanedContacts.length === 0,
      detail:
        orphanedContacts.length === 0
          ? `All ${state.contacts.length} contacts have valid company links.`
          : `${orphanedContacts.length} contact(s) reference a missing company: ${orphanedContacts
              .map((c) => `${c.id} -> ${c.companyId}`)
              .join(", ")}`,
    },
    {
      id: "dealsReferenceValidCompany",
      number: 3,
      name: "dealsReferenceValidCompany",
      rule: "Every deal must reference an existing company.",
      passed: orphanedDeals.length === 0,
      detail:
        orphanedDeals.length === 0
          ? `All ${state.deals.length} deals reference an existing company.`
          : `${orphanedDeals.length} deal(s) reference a missing company: ${orphanedDeals
              .map((d) => `${d.id} -> ${d.companyId}`)
              .join(", ")}`,
    },
    {
      id: "dealContactMatchesCompany",
      number: 4,
      name: "dealContactMatchesCompany",
      rule: "A deal's contact, if present, must belong to the same company.",
      passed: mismatchedDealContacts.length === 0,
      detail:
        mismatchedDealContacts.length === 0
          ? "Every deal contact matches its deal's company."
          : `Mismatch on deal(s): ${mismatchedDealContacts
              .map((d) => `${d.name} (${d.id})`)
              .join(", ")}`,
    },
    {
      id: "noNegativeDealValues",
      number: 5,
      name: "noNegativeDealValues",
      rule: "Deal values cannot be negative.",
      passed: negativeDeals.length === 0,
      detail:
        negativeDeals.length === 0
          ? `All ${state.deals.length} deals have non-negative values.`
          : `Negative deal value found: ${negativeDeals
              .map((d) => `${d.name} (£${d.value})`)
              .join(", ")}`,
    },
    {
      id: "onlyValidDealStages",
      number: 6,
      name: "onlyValidDealStages",
      rule: "Every deal must have a valid stage (Lead–Lost).",
      passed: invalidStageDeals.length === 0,
      detail:
        invalidStageDeals.length === 0
          ? "All deals use valid pipeline stages."
          : `Invalid stage on: ${invalidStageDeals
              .map((d) => `${d.name} ("${d.stage}")`)
              .join(", ")}`,
    },
    {
      id: "noOrphanedRecords",
      number: 7,
      name: "noOrphanedRecords",
      rule: "Deleting a company or record must not leave orphaned links.",
      passed: totalOrphans === 0,
      detail:
        totalOrphans === 0
          ? "Zero orphaned references across contacts, deals, and activities."
          : `Found ${totalOrphans} orphaned reference(s) (${orphanedContacts.length} contacts, ${orphanedDeals.length} deals, ${orphanedActivityLinks.length} activities).`,
    },
    {
      id: "dashboardTotalsMatchState",
      number: 8,
      name: "dashboardTotalsMatchState",
      rule: "Dashboard totals must always equal derived values from state.",
      passed: metricsMatch,
      detail: metricsMatch
        ? `Dashboard pipeline (£${displayedMetrics.totalPipelineValue.toLocaleString("en-GB")}) matches open deals.`
        : `Dashboard shows £${displayedMetrics.totalPipelineValue.toLocaleString("en-GB")} pipeline, but true open deals total £${trueOpenPipeline.toLocaleString("en-GB")}.`,
    },
    {
      id: "activityCompletionSideEffectFree",
      number: 9,
      name: "activityCompletionSideEffectFree",
      rule: "Completing an activity must not modify its linked contact or deal.",
      passed: rule9Passed,
      detail: rule9Passed
        ? "No unintended mutations detected when toggling activities."
        : options!.sideEffectViolation!,
    },
    {
      id: "noDuplicateDeals",
      number: 10,
      name: "noDuplicateDeals",
      rule: "Rapid/double submissions must not create duplicate deals.",
      passed: duplicateDeals.length === 0,
      detail:
        duplicateDeals.length === 0
          ? `All ${state.deals.length} deals are unique (no double-submit duplicates).`
          : `Duplicate deal created by double-submit: ${duplicateDeals
              .map(([, ids]) => ids.join(" & "))
              .join("; ")}`,
    },
    {
      id: "noEventListenerLeak",
      number: 11,
      name: "noEventListenerLeak",
      rule: "Opening and closing modals must clean up all event listeners (noResourceLeak).",
      passed: leakedListeners < 20,
      detail:
        leakedListeners === 0
          ? "Zero leaked modal listeners detected."
          : `${leakedListeners} leaked window listeners accumulated (threshold: 20).`,
    },
  ];
}
