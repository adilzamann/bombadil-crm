import type { BugFlags } from "@/lib/bug-lab";
import {
  ACTIVITY_TYPES,
  DEAL_STAGES,
  OPEN_DEAL_STAGES,
  type ActionResult,
  type Activity,
  type ActivityInput,
  type ActivityType,
  type Company,
  type CompanyInput,
  type Contact,
  type ContactInput,
  type CRMState,
  type DashboardMetrics,
  type Deal,
  type DealInput,
  type DealStage,
} from "@/types/crm";

export function generateId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidDealStage(stage: string): stage is DealStage {
  return (DEAL_STAGES as readonly string[]).includes(stage);
}

export function isValidActivityType(type: string): type is ActivityType {
  return (ACTIVITY_TYPES as readonly string[]).includes(type);
}

function isValidEmailFormat(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatDate(isoOrDate: string): string {
  if (!isoOrDate) return "—";
  const parsed = new Date(isoOrDate);
  if (Number.isNaN(parsed.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

export function getContactFullName(contact: Pick<Contact, "firstName" | "lastName">): string {
  return `${contact.firstName} ${contact.lastName}`.trim();
}

// ============================================================================
// Companies
// ============================================================================

export function createCompany(
  state: CRMState,
  input: CompanyInput
): ActionResult<Company> {
  const name = input.name.trim();
  if (!name) {
    return { ok: false, error: "Company name is required." };
  }

  if (
    input.employeeCount !== null &&
    (!Number.isFinite(input.employeeCount) || input.employeeCount < 0)
  ) {
    return { ok: false, error: "Employee count cannot be negative." };
  }

  const company: Company = {
    id: generateId("comp"),
    name,
    website: input.website.trim(),
    industry: input.industry.trim(),
    employeeCount:
      input.employeeCount === null ? null : Math.floor(input.employeeCount),
    notes: input.notes.trim(),
    createdAt: new Date().toISOString(),
  };

  return {
    ok: true,
    data: company,
    state: {
      ...state,
      companies: [company, ...state.companies],
    },
  };
}

export function updateCompany(
  state: CRMState,
  id: string,
  input: CompanyInput
): ActionResult<Company> {
  const existing = state.companies.find((c) => c.id === id);
  if (!existing) {
    return { ok: false, error: "Company not found." };
  }

  const name = input.name.trim();
  if (!name) {
    return { ok: false, error: "Company name is required." };
  }

  if (
    input.employeeCount !== null &&
    (!Number.isFinite(input.employeeCount) || input.employeeCount < 0)
  ) {
    return { ok: false, error: "Employee count cannot be negative." };
  }

  const updated: Company = {
    ...existing,
    name,
    website: input.website.trim(),
    industry: input.industry.trim(),
    employeeCount:
      input.employeeCount === null ? null : Math.floor(input.employeeCount),
    notes: input.notes.trim(),
  };

  return {
    ok: true,
    data: updated,
    state: {
      ...state,
      companies: state.companies.map((c) => (c.id === id ? updated : c)),
    },
  };
}

export function getCompanyAssociations(state: CRMState, companyId: string) {
  const contacts = state.contacts.filter((c) => c.companyId === companyId);
  const deals = state.deals.filter((d) => d.companyId === companyId);
  return { contacts, deals };
}

/**
 * Business Rule 7: Deleting a company must not leave orphaned contacts or deals.
 * Prevents deletion while any contacts or deals remain linked to the company.
 */
export function deleteCompany(
  state: CRMState,
  id: string,
  bugs?: Partial<BugFlags>
): ActionResult {
  const existing = state.companies.find((c) => c.id === id);
  if (!existing) {
    return { ok: false, error: "Company not found." };
  }

  if (!bugs?.allowOrphanCompanyDelete) {
    const { contacts, deals } = getCompanyAssociations(state, id);
    if (contacts.length > 0 || deals.length > 0) {
      const parts: string[] = [];
      if (contacts.length > 0) {
        parts.push(
          `${contacts.length} ${contacts.length === 1 ? "contact" : "contacts"}`
        );
      }
      if (deals.length > 0) {
        parts.push(`${deals.length} ${deals.length === 1 ? "deal" : "deals"}`);
      }
      return {
        ok: false,
        error: `Cannot delete ${existing.name}: still linked to ${parts.join(" and ")}. Reassign or remove them first.`,
      };
    }
  }

  return {
    ok: true,
    state: {
      ...state,
      companies: state.companies.filter((c) => c.id !== id),
    },
  };
}

// ============================================================================
// Contacts
// ============================================================================

export function createContact(
  state: CRMState,
  input: ContactInput,
  bugs?: Partial<BugFlags>
): ActionResult<Contact> {
  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();
  const email = input.email.trim();
  const normalized = normalizeEmail(email);

  if (!firstName || !lastName) {
    return { ok: false, error: "First name and last name are required." };
  }
  if (!email || !isValidEmailFormat(email)) {
    return { ok: false, error: "A valid email address is required." };
  }

  // Business Rule 1: Contact emails must be unique.
  const duplicateEmail = state.contacts.some((c) =>
    bugs?.caseSensitiveEmail
      ? c.email.trim() === email
      : normalizeEmail(c.email) === normalized
  );
  if (duplicateEmail) {
    return {
      ok: false,
      error: `A contact with email "${email}" already exists.`,
    };
  }

  // Business Rule 2: Every contact must reference an existing company, or have no company.
  const companyId = input.companyId || null;
  if (companyId !== null && !state.companies.some((c) => c.id === companyId)) {
    return {
      ok: false,
      error: "Selected company does not exist.",
    };
  }

  const contact: Contact = {
    id: generateId("cont"),
    firstName,
    lastName,
    email,
    phone: input.phone.trim(),
    companyId,
    jobTitle: input.jobTitle.trim(),
    notes: input.notes.trim(),
    createdAt: new Date().toISOString(),
  };

  return {
    ok: true,
    data: contact,
    state: {
      ...state,
      contacts: [contact, ...state.contacts],
    },
  };
}

export function updateContact(
  state: CRMState,
  id: string,
  input: ContactInput,
  bugs?: Partial<BugFlags>
): ActionResult<Contact> {
  const existing = state.contacts.find((c) => c.id === id);
  if (!existing) {
    return { ok: false, error: "Contact not found." };
  }

  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();
  const email = input.email.trim();
  const normalized = normalizeEmail(email);

  if (!firstName || !lastName) {
    return { ok: false, error: "First name and last name are required." };
  }
  if (!email || !isValidEmailFormat(email)) {
    return { ok: false, error: "A valid email address is required." };
  }

  // Business Rule 1: Contact emails must be unique.
  const duplicateEmail = state.contacts.some(
    (c) =>
      c.id !== id &&
      (bugs?.caseSensitiveEmail
        ? c.email.trim() === email
        : normalizeEmail(c.email) === normalized)
  );
  if (duplicateEmail) {
    return {
      ok: false,
      error: `Another contact already uses the email "${email}".`,
    };
  }

  // Business Rule 2: Every contact must reference an existing company, or have no company.
  const companyId = input.companyId || null;
  if (companyId !== null && !state.companies.some((c) => c.id === companyId)) {
    return {
      ok: false,
      error: "Selected company does not exist.",
    };
  }

  const updated: Contact = {
    ...existing,
    firstName,
    lastName,
    email,
    phone: input.phone.trim(),
    companyId,
    jobTitle: input.jobTitle.trim(),
    notes: input.notes.trim(),
  };

  // Business Rule 4: If the contact's company changed, clear contactId on deals
  // whose company no longer matches this contact's company so no deal violates Rule 4.
  let unlinkedDealsCount = 0;
  const nextDeals = bugs?.staleContactOnCompanyChange
    ? state.deals
    : state.deals.map((deal) => {
        if (deal.contactId === id && deal.companyId !== companyId) {
          unlinkedDealsCount += 1;
          return { ...deal, contactId: null };
        }
        return deal;
      });

  return {
    ok: true,
    data: updated,
    warning:
      unlinkedDealsCount > 0
        ? `Unlinked from ${unlinkedDealsCount} ${unlinkedDealsCount === 1 ? "deal" : "deals"} belonging to a different company.`
        : undefined,
    state: {
      ...state,
      contacts: state.contacts.map((c) => (c.id === id ? updated : c)),
      deals: nextDeals,
    },
  };
}

export function deleteContact(state: CRMState, id: string): ActionResult {
  const existing = state.contacts.find((c) => c.id === id);
  if (!existing) {
    return { ok: false, error: "Contact not found." };
  }

  return {
    ok: true,
    state: {
      ...state,
      contacts: state.contacts.filter((c) => c.id !== id),
      deals: state.deals.map((d) =>
        d.contactId === id ? { ...d, contactId: null } : d
      ),
      activities: state.activities.map((a) =>
        a.contactId === id ? { ...a, contactId: null } : a
      ),
    },
  };
}

// ============================================================================
// Deals
// ============================================================================

export function createDeal(
  state: CRMState,
  input: DealInput,
  bugs?: Partial<BugFlags>
): ActionResult<Deal> {
  const name = input.name.trim();
  if (!name) {
    return { ok: false, error: "Deal name is required." };
  }

  // Business Rule 3: Every deal must reference an existing company.
  if (!input.companyId || !state.companies.some((c) => c.id === input.companyId)) {
    return { ok: false, error: "Deal must reference an existing company." };
  }

  // Business Rule 4: A deal's associated contact, if present, must belong to the same company.
  const contactId = input.contactId || null;
  if (contactId !== null) {
    const contact = state.contacts.find((c) => c.id === contactId);
    if (!contact) {
      return { ok: false, error: "Selected contact does not exist." };
    }
    if (contact.companyId !== input.companyId) {
      return {
        ok: false,
        error: "Selected contact must belong to the same company as the deal.",
      };
    }
  }

  // Business Rule 5: Deal values cannot be negative.
  if (
    typeof input.value !== "number" ||
    !Number.isFinite(input.value) ||
    (!bugs?.allowNegativeDealValue && input.value < 0)
  ) {
    return { ok: false, error: "Deal value cannot be negative." };
  }

  // Business Rule 6: A deal cannot have an invalid stage.
  if (!isValidDealStage(input.stage)) {
    return { ok: false, error: "Invalid deal stage." };
  }

  const deal: Deal = {
    id: generateId("deal"),
    name,
    companyId: input.companyId,
    contactId,
    value: Math.round(input.value * 100) / 100,
    stage: input.stage,
    expectedCloseDate: input.expectedCloseDate.trim(),
    createdAt: new Date().toISOString(),
  };

  return {
    ok: true,
    data: deal,
    state: {
      ...state,
      deals: [deal, ...state.deals],
    },
  };
}

export function updateDeal(
  state: CRMState,
  id: string,
  input: DealInput,
  bugs?: Partial<BugFlags>
): ActionResult<Deal> {
  const existing = state.deals.find((d) => d.id === id);
  if (!existing) {
    return { ok: false, error: "Deal not found." };
  }

  const name = input.name.trim();
  if (!name) {
    return { ok: false, error: "Deal name is required." };
  }

  // Business Rule 3: Every deal must reference an existing company.
  if (!input.companyId || !state.companies.some((c) => c.id === input.companyId)) {
    return { ok: false, error: "Deal must reference an existing company." };
  }

  // Business Rule 4: A deal's associated contact, if present, must belong to the same company.
  const contactId = input.contactId || null;
  if (contactId !== null) {
    const contact = state.contacts.find((c) => c.id === contactId);
    if (!contact) {
      return { ok: false, error: "Selected contact does not exist." };
    }
    if (contact.companyId !== input.companyId) {
      return {
        ok: false,
        error: "Selected contact must belong to the same company as the deal.",
      };
    }
  }

  // Business Rule 5: Deal values cannot be negative.
  if (
    typeof input.value !== "number" ||
    !Number.isFinite(input.value) ||
    (!bugs?.allowNegativeDealValue && input.value < 0)
  ) {
    return { ok: false, error: "Deal value cannot be negative." };
  }

  // Business Rule 6: A deal cannot have an invalid stage.
  if (!isValidDealStage(input.stage)) {
    return { ok: false, error: "Invalid deal stage." };
  }

  const updated: Deal = {
    ...existing,
    name,
    companyId: input.companyId,
    contactId,
    value: Math.round(input.value * 100) / 100,
    stage: input.stage,
    expectedCloseDate: input.expectedCloseDate.trim(),
  };

  return {
    ok: true,
    data: updated,
    state: {
      ...state,
      deals: state.deals.map((d) => (d.id === id ? updated : d)),
    },
  };
}

export function changeDealStage(
  state: CRMState,
  id: string,
  stage: DealStage,
  bugs?: Partial<BugFlags>
): ActionResult<Deal> {
  const existing = state.deals.find((d) => d.id === id);
  if (!existing) {
    return { ok: false, error: "Deal not found." };
  }

  // Business Rule 6: A deal cannot have an invalid stage.
  if (!isValidDealStage(stage)) {
    return { ok: false, error: "Invalid deal stage." };
  }

  // Multi-step Bug Lab fault: reopening a Won deal back to Lead writes an invalid stage
  const resolvedStage =
    bugs?.reopenWonDealInvalidStage &&
    existing.stage === "Won" &&
    stage === "Lead"
      ? ("Reopened" as DealStage)
      : stage;

  const updated: Deal = { ...existing, stage: resolvedStage };

  return {
    ok: true,
    data: updated,
    state: {
      ...state,
      deals: state.deals.map((d) => (d.id === id ? updated : d)),
    },
  };
}

export function deleteDeal(state: CRMState, id: string): ActionResult {
  const existing = state.deals.find((d) => d.id === id);
  if (!existing) {
    return { ok: false, error: "Deal not found." };
  }

  return {
    ok: true,
    state: {
      ...state,
      deals: state.deals.filter((d) => d.id !== id),
      activities: state.activities.map((a) =>
        a.dealId === id ? { ...a, dealId: null } : a
      ),
    },
  };
}

// ============================================================================
// Activities
// ============================================================================

export function createActivity(
  state: CRMState,
  input: ActivityInput
): ActionResult<Activity> {
  const title = input.title.trim();
  if (!title) {
    return { ok: false, error: "Activity title is required." };
  }

  if (!isValidActivityType(input.type)) {
    return { ok: false, error: "Invalid activity type." };
  }

  const contactId = input.contactId || null;
  if (contactId !== null && !state.contacts.some((c) => c.id === contactId)) {
    return { ok: false, error: "Selected contact does not exist." };
  }

  const dealId = input.dealId || null;
  if (dealId !== null && !state.deals.some((d) => d.id === dealId)) {
    return { ok: false, error: "Selected deal does not exist." };
  }

  const activity: Activity = {
    id: generateId("act"),
    type: input.type,
    title,
    description: input.description.trim(),
    contactId,
    dealId,
    completed: false,
    completedAt: null,
    createdAt: new Date().toISOString(),
  };

  return {
    ok: true,
    data: activity,
    state: {
      ...state,
      activities: [activity, ...state.activities],
    },
  };
}

/**
 * Business Rule 9: Completing an activity must not delete or modify its associated contact or deal.
 */
export function toggleActivityCompleted(
  state: CRMState,
  id: string,
  bugs?: Partial<BugFlags>
): ActionResult<Activity> {
  const existing = state.activities.find((a) => a.id === id);
  if (!existing) {
    return { ok: false, error: "Activity not found." };
  }

  const nextCompleted = !existing.completed;
  const updated: Activity = {
    ...existing,
    completed: nextCompleted,
    completedAt: nextCompleted ? new Date().toISOString() : null,
  };

  const nextDeals =
    bugs?.mutateDealOnActivityComplete && nextCompleted && existing.dealId
      ? state.deals.map((d) =>
          d.id === existing.dealId ? { ...d, stage: "Won" as DealStage } : d
        )
      : state.deals;

  return {
    ok: true,
    data: updated,
    state: {
      ...state,
      deals: nextDeals,
      activities: state.activities.map((a) => (a.id === id ? updated : a)),
    },
  };
}

export function deleteActivity(state: CRMState, id: string): ActionResult {
  const existing = state.activities.find((a) => a.id === id);
  if (!existing) {
    return { ok: false, error: "Activity not found." };
  }

  return {
    ok: true,
    state: {
      ...state,
      activities: state.activities.filter((a) => a.id !== id),
    },
  };
}

// ============================================================================
// Dashboard Derived Metrics (Business Rule 8)
// ============================================================================

export function computeDashboardMetrics(
  state: CRMState,
  bugs?: Partial<BugFlags>
): DashboardMetrics {
  const stageBreakdown: Record<DealStage, { count: number; value: number }> = {
    Lead: { count: 0, value: 0 },
    Qualified: { count: 0, value: 0 },
    Proposal: { count: 0, value: 0 },
    Negotiation: { count: 0, value: 0 },
    Won: { count: 0, value: 0 },
    Lost: { count: 0, value: 0 },
  };

  let totalPipelineValue = 0;
  let dealsWonCount = 0;
  let dealsWonValue = 0;
  let dealsLostCount = 0;
  let dealsLostValue = 0;

  for (const deal of state.deals) {
    const safeValue = Number.isFinite(deal.value)
      ? bugs?.allowNegativeDealValue
        ? deal.value
        : Math.max(0, deal.value)
      : 0;
    if (isValidDealStage(deal.stage)) {
      stageBreakdown[deal.stage].count += 1;
      stageBreakdown[deal.stage].value += safeValue;
    }

    if (OPEN_DEAL_STAGES.includes(deal.stage)) {
      totalPipelineValue += safeValue;
    } else if (deal.stage === "Won") {
      dealsWonCount += 1;
      dealsWonValue += safeValue;
    } else if (deal.stage === "Lost") {
      dealsLostCount += 1;
      dealsLostValue += safeValue;
      if (bugs?.corruptPipelineMetric) {
        totalPipelineValue += safeValue;
      }
    }
  }

  const recentActivities = [...state.activities]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 6);

  return {
    totalContacts: state.contacts.length,
    totalCompanies: state.companies.length,
    totalDeals: state.deals.length,
    totalPipelineValue,
    dealsWonCount,
    dealsWonValue,
    dealsLostCount,
    dealsLostValue,
    stageBreakdown,
    recentActivities,
  };
}

// ============================================================================
// Defensive Sanitization for localStorage Recovery
// ============================================================================

export function sanitizeState(raw: unknown): CRMState | null {
  if (!raw || typeof raw !== "object") return null;
  const candidate = raw as Partial<CRMState>;
  if (
    !Array.isArray(candidate.companies) ||
    !Array.isArray(candidate.contacts) ||
    !Array.isArray(candidate.deals) ||
    !Array.isArray(candidate.activities)
  ) {
    return null;
  }

  const companies: Company[] = candidate.companies
    .filter((c): c is Company => Boolean(c && typeof c.id === "string" && typeof c.name === "string"))
    .map((c) => ({
      id: c.id,
      name: c.name,
      website: typeof c.website === "string" ? c.website : "",
      industry: typeof c.industry === "string" ? c.industry : "",
      employeeCount:
        typeof c.employeeCount === "number" && Number.isFinite(c.employeeCount) && c.employeeCount >= 0
          ? Math.floor(c.employeeCount)
          : null,
      notes: typeof c.notes === "string" ? c.notes : "",
      createdAt: typeof c.createdAt === "string" ? c.createdAt : new Date().toISOString(),
    }));

  const companyIds = new Set(companies.map((c) => c.id));
  const seenEmails = new Set<string>();

  const contacts: Contact[] = [];
  for (const c of candidate.contacts) {
    if (!c || typeof c.id !== "string" || typeof c.email !== "string") continue;
    const norm = normalizeEmail(c.email);
    if (!norm || seenEmails.has(norm)) continue;
    seenEmails.add(norm);
    const validCompanyId =
      typeof c.companyId === "string" && companyIds.has(c.companyId)
        ? c.companyId
        : null;
    contacts.push({
      id: c.id,
      firstName: typeof c.firstName === "string" ? c.firstName : "",
      lastName: typeof c.lastName === "string" ? c.lastName : "",
      email: c.email.trim(),
      phone: typeof c.phone === "string" ? c.phone : "",
      companyId: validCompanyId,
      jobTitle: typeof c.jobTitle === "string" ? c.jobTitle : "",
      notes: typeof c.notes === "string" ? c.notes : "",
      createdAt: typeof c.createdAt === "string" ? c.createdAt : new Date().toISOString(),
    });
  }

  const contactById = new Map(contacts.map((c) => [c.id, c]));

  const deals: Deal[] = [];
  for (const d of candidate.deals) {
    if (!d || typeof d.id !== "string" || typeof d.name !== "string") continue;
    if (typeof d.companyId !== "string" || !companyIds.has(d.companyId)) continue;
    if (typeof d.stage !== "string" || !isValidDealStage(d.stage)) continue;
    const value =
      typeof d.value === "number" && Number.isFinite(d.value) && d.value >= 0
        ? d.value
        : 0;
    const contact =
      typeof d.contactId === "string" ? contactById.get(d.contactId) : undefined;
    const validContactId =
      contact && contact.companyId === d.companyId ? contact.id : null;
    deals.push({
      id: d.id,
      name: d.name,
      companyId: d.companyId,
      contactId: validContactId,
      value,
      stage: d.stage,
      expectedCloseDate:
        typeof d.expectedCloseDate === "string" ? d.expectedCloseDate : "",
      createdAt: typeof d.createdAt === "string" ? d.createdAt : new Date().toISOString(),
    });
  }

  const dealIds = new Set(deals.map((d) => d.id));

  const activities: Activity[] = [];
  for (const a of candidate.activities) {
    if (!a || typeof a.id !== "string" || typeof a.title !== "string") continue;
    const type: ActivityType =
      typeof a.type === "string" && isValidActivityType(a.type) ? a.type : "Note";
    const validContactId =
      typeof a.contactId === "string" && contactById.has(a.contactId)
        ? a.contactId
        : null;
    const validDealId =
      typeof a.dealId === "string" && dealIds.has(a.dealId) ? a.dealId : null;
    activities.push({
      id: a.id,
      type,
      title: a.title,
      description: typeof a.description === "string" ? a.description : "",
      contactId: validContactId,
      dealId: validDealId,
      completed: Boolean(a.completed),
      completedAt:
        a.completed && typeof a.completedAt === "string" ? a.completedAt : null,
      createdAt: typeof a.createdAt === "string" ? a.createdAt : new Date().toISOString(),
    });
  }

  return { companies, contacts, deals, activities };
}
