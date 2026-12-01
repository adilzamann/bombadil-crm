import { sanitizeState } from "@/lib/crm-logic";
import { createSeedState } from "@/lib/seed-data";
import type { CRMState } from "@/types/crm";

export const CRM_STORAGE_KEY = "minicrm_state_v1";

function isStructurallyValidState(raw: unknown): raw is CRMState {
  if (!raw || typeof raw !== "object") return false;
  const candidate = raw as Partial<CRMState>;
  return (
    Array.isArray(candidate.companies) &&
    Array.isArray(candidate.contacts) &&
    Array.isArray(candidate.deals) &&
    Array.isArray(candidate.activities)
  );
}

export function loadCRMState(options?: { skipSanitize?: boolean }): CRMState {
  if (typeof window === "undefined") {
    return createSeedState();
  }

  try {
    const raw = window.localStorage.getItem(CRM_STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedState();
      saveCRMState(seeded);
      return seeded;
    }

    const parsed: unknown = JSON.parse(raw);
    if (options?.skipSanitize && isStructurallyValidState(parsed)) {
      return parsed;
    }

    const sanitized = sanitizeState(parsed);
    if (!sanitized) {
      const seeded = createSeedState();
      saveCRMState(seeded);
      return seeded;
    }
    return sanitized;
  } catch {
    const seeded = createSeedState();
    saveCRMState(seeded);
    return seeded;
  }
}

export function saveCRMState(state: CRMState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CRM_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in constrained environments
  }
}
