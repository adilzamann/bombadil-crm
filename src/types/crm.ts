export const DEAL_STAGES = [
  "Lead",
  "Qualified",
  "Proposal",
  "Negotiation",
  "Won",
  "Lost",
] as const;

export type DealStage = (typeof DEAL_STAGES)[number];

export const OPEN_DEAL_STAGES: readonly DealStage[] = [
  "Lead",
  "Qualified",
  "Proposal",
  "Negotiation",
] as const;

export const ACTIVITY_TYPES = ["Call", "Email", "Meeting", "Note"] as const;

export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export interface Company {
  id: string;
  name: string;
  website: string;
  industry: string;
  employeeCount: number | null;
  notes: string;
  createdAt: string;
}

export interface Contact {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  companyId: string | null;
  jobTitle: string;
  notes: string;
  createdAt: string;
}

export interface Deal {
  id: string;
  name: string;
  companyId: string;
  contactId: string | null;
  value: number;
  stage: DealStage;
  expectedCloseDate: string;
  createdAt: string;
}

export interface Activity {
  id: string;
  type: ActivityType;
  title: string;
  description: string;
  contactId: string | null;
  dealId: string | null;
  completed: boolean;
  completedAt: string | null;
  createdAt: string;
}

export interface CRMState {
  companies: Company[];
  contacts: Contact[];
  deals: Deal[];
  activities: Activity[];
}

export type CompanyInput = Omit<Company, "id" | "createdAt">;
export type ContactInput = Omit<Contact, "id" | "createdAt">;
export type DealInput = Omit<Deal, "id" | "createdAt">;
export type ActivityInput = Omit<
  Activity,
  "id" | "createdAt" | "completed" | "completedAt"
>;

export type ActionResult<T = undefined> =
  | { ok: true; state: CRMState; data?: T; warning?: string }
  | { ok: false; error: string };

export interface DashboardMetrics {
  totalContacts: number;
  totalCompanies: number;
  totalDeals: number;
  totalPipelineValue: number;
  dealsWonCount: number;
  dealsWonValue: number;
  dealsLostCount: number;
  dealsLostValue: number;
  stageBreakdown: Record<DealStage, { count: number; value: number }>;
  recentActivities: Activity[];
}
