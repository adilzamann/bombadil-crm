"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  BUG_STORAGE_KEY,
  DEFAULT_BUG_FLAGS,
  evaluateInvariants,
  loadBugFlags,
  saveBugFlags,
  type BugFlags,
  type BugId,
  type InvariantCheckResult,
} from "@/lib/bug-lab";
import {
  changeDealStage,
  computeDashboardMetrics,
  createActivity,
  createCompany,
  createContact,
  createDeal,
  deleteActivity,
  deleteCompany,
  deleteContact,
  deleteDeal,
  toggleActivityCompleted,
  updateCompany,
  updateContact,
  updateDeal,
} from "@/lib/crm-logic";
import { createSeedState } from "@/lib/seed-data";
import { CRM_STORAGE_KEY, loadCRMState, saveCRMState } from "@/lib/storage";
import type {
  ActionResult,
  Activity,
  ActivityInput,
  Company,
  CompanyInput,
  Contact,
  ContactInput,
  CRMState,
  DashboardMetrics,
  Deal,
  DealInput,
  DealStage,
} from "@/types/crm";

interface CRMContextValue {
  state: CRMState;
  isHydrated: boolean;
  metrics: DashboardMetrics;
  bugFlags: BugFlags;
  activeBugCount: number;
  invariants: InvariantCheckResult[];
  violations: InvariantCheckResult[];
  violationCount: number;
  lastSideEffectViolation: string | null;
  leakedListenerCount: number;
  recordLeakedListeners: (count: number) => void;
  toggleBug: (id: BugId) => void;
  setBugEnabled: (id: BugId, enabled: boolean) => void;
  clearAllBugs: () => void;
  addCompany: (input: CompanyInput) => ActionResult<Company>;
  editCompany: (id: string, input: CompanyInput) => ActionResult<Company>;
  removeCompany: (id: string) => ActionResult;
  addContact: (input: ContactInput) => ActionResult<Contact>;
  editContact: (id: string, input: ContactInput) => ActionResult<Contact>;
  removeContact: (id: string) => ActionResult;
  addDeal: (input: DealInput) => ActionResult<Deal>;
  editDeal: (id: string, input: DealInput) => ActionResult<Deal>;
  setDealStage: (id: string, stage: DealStage) => ActionResult<Deal>;
  removeDeal: (id: string) => ActionResult;
  addActivity: (input: ActivityInput) => ActionResult<Activity>;
  toggleActivity: (id: string) => ActionResult<Activity>;
  removeActivity: (id: string) => ActionResult;
  resetDemoData: () => void;
}

const CRMContext = createContext<CRMContextValue | null>(null);

export function CRMProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<CRMState>(() => createSeedState());
  const [bugFlags, setBugFlags] = useState<BugFlags>(() => ({
    ...DEFAULT_BUG_FLAGS,
  }));
  const [lastSideEffectViolation, setLastSideEffectViolation] = useState<
    string | null
  >(null);
  const [leakedListenerCount, setLeakedListenerCount] = useState(0);
  const [isHydrated, setIsHydrated] = useState(false);

  const stateRef = useRef<CRMState>(state);
  const bugFlagsRef = useRef<BugFlags>(bugFlags);

  useEffect(() => {
    const loadedBugs = loadBugFlags();
    bugFlagsRef.current = loadedBugs;
    setBugFlags(loadedBugs);

    const hasActiveBugs = Object.values(loadedBugs).some(Boolean);
    const loaded = loadCRMState({ skipSanitize: hasActiveBugs });
    stateRef.current = loaded;
    setState(loaded);
    setIsHydrated(true);

    const handleStorage = (event: StorageEvent) => {
      if (event.key === BUG_STORAGE_KEY) {
        const refreshedBugs = loadBugFlags();
        bugFlagsRef.current = refreshedBugs;
        setBugFlags(refreshedBugs);
      }
      if (event.key === CRM_STORAGE_KEY) {
        const refreshed = loadCRMState({
          skipSanitize: Object.values(bugFlagsRef.current).some(Boolean),
        });
        stateRef.current = refreshed;
        setState(refreshed);
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const commit = useCallback(<T,>(result: ActionResult<T>): ActionResult<T> => {
    if (result.ok) {
      stateRef.current = result.state;
      saveCRMState(result.state);
      setState(result.state);
    }
    return result;
  }, []);

  const setBugEnabled = useCallback((id: BugId, enabled: boolean) => {
    const next: BugFlags = { ...bugFlagsRef.current, [id]: enabled };
    bugFlagsRef.current = next;
    saveBugFlags(next);
    setBugFlags(next);
  }, []);

  const toggleBug = useCallback((id: BugId) => {
    const next: BugFlags = {
      ...bugFlagsRef.current,
      [id]: !bugFlagsRef.current[id],
    };
    bugFlagsRef.current = next;
    saveBugFlags(next);
    setBugFlags(next);
  }, []);

  const clearAllBugs = useCallback(() => {
    const next: BugFlags = { ...DEFAULT_BUG_FLAGS };
    bugFlagsRef.current = next;
    saveBugFlags(next);
    setBugFlags(next);
    setLastSideEffectViolation(null);
    setLeakedListenerCount(0);
  }, []);

  const recordLeakedListeners = useCallback((count: number) => {
    setLeakedListenerCount((prev) => prev + count);
  }, []);

  const addCompany = useCallback(
    (input: CompanyInput) => commit(createCompany(stateRef.current, input)),
    [commit]
  );

  const editCompany = useCallback(
    (id: string, input: CompanyInput) =>
      commit(updateCompany(stateRef.current, id, input)),
    [commit]
  );

  const removeCompany = useCallback(
    (id: string) =>
      commit(deleteCompany(stateRef.current, id, bugFlagsRef.current)),
    [commit]
  );

  const addContact = useCallback(
    (input: ContactInput) =>
      commit(createContact(stateRef.current, input, bugFlagsRef.current)),
    [commit]
  );

  const editContact = useCallback(
    (id: string, input: ContactInput) =>
      commit(updateContact(stateRef.current, id, input, bugFlagsRef.current)),
    [commit]
  );

  const removeContact = useCallback(
    (id: string) => commit(deleteContact(stateRef.current, id)),
    [commit]
  );

  const addDeal = useCallback(
    (input: DealInput) =>
      commit(createDeal(stateRef.current, input, bugFlagsRef.current)),
    [commit]
  );

  const editDeal = useCallback(
    (id: string, input: DealInput) =>
      commit(updateDeal(stateRef.current, id, input, bugFlagsRef.current)),
    [commit]
  );

  const setDealStage = useCallback(
    (id: string, stage: DealStage) =>
      commit(changeDealStage(stateRef.current, id, stage, bugFlagsRef.current)),
    [commit]
  );

  const removeDeal = useCallback(
    (id: string) => commit(deleteDeal(stateRef.current, id)),
    [commit]
  );

  const addActivity = useCallback(
    (input: ActivityInput) => commit(createActivity(stateRef.current, input)),
    [commit]
  );

  const toggleActivity = useCallback(
    (id: string) => {
      const before = stateRef.current;
      const result = commit(
        toggleActivityCompleted(before, id, bugFlagsRef.current)
      );
      if (result.ok) {
        const dealChanged =
          JSON.stringify(before.deals) !== JSON.stringify(result.state.deals);
        const contactChanged =
          JSON.stringify(before.contacts) !==
          JSON.stringify(result.state.contacts);
        if (dealChanged || contactChanged) {
          setLastSideEffectViolation(
            `Toggling activity "${result.data?.title ?? id}" unexpectedly mutated a linked deal or contact.`
          );
        }
      }
      return result;
    },
    [commit]
  );

  const removeActivity = useCallback(
    (id: string) => commit(deleteActivity(stateRef.current, id)),
    [commit]
  );

  const resetDemoData = useCallback(() => {
    const seeded = createSeedState();
    stateRef.current = seeded;
    saveCRMState(seeded);
    setState(seeded);
    setLastSideEffectViolation(null);
    setLeakedListenerCount(0);
  }, []);

  const metrics = useMemo(
    () => computeDashboardMetrics(state, bugFlags),
    [state, bugFlags]
  );

  const activeBugCount = useMemo(
    () => Object.values(bugFlags).filter(Boolean).length,
    [bugFlags]
  );

  // Continuously evaluate every CRM invariant so violations can be surfaced
  // anywhere in the app (not just the Bombadil Lab page).
  const invariants = useMemo(
    () =>
      evaluateInvariants(state, metrics, {
        sideEffectViolation: lastSideEffectViolation,
        leakedListenerCount,
      }),
    [state, metrics, lastSideEffectViolation, leakedListenerCount]
  );

  const violations = useMemo(
    () => invariants.filter((check) => !check.passed),
    [invariants]
  );

  const violationCount = violations.length;

  const value = useMemo<CRMContextValue>(
    () => ({
      state,
      isHydrated,
      metrics,
      bugFlags,
      activeBugCount,
      invariants,
      violations,
      violationCount,
      lastSideEffectViolation,
      leakedListenerCount,
      recordLeakedListeners,
      toggleBug,
      setBugEnabled,
      clearAllBugs,
      addCompany,
      editCompany,
      removeCompany,
      addContact,
      editContact,
      removeContact,
      addDeal,
      editDeal,
      setDealStage,
      removeDeal,
      addActivity,
      toggleActivity,
      removeActivity,
      resetDemoData,
    }),
    [
      state,
      isHydrated,
      metrics,
      bugFlags,
      activeBugCount,
      invariants,
      violations,
      violationCount,
      lastSideEffectViolation,
      leakedListenerCount,
      recordLeakedListeners,
      toggleBug,
      setBugEnabled,
      clearAllBugs,
      addCompany,
      editCompany,
      removeCompany,
      addContact,
      editContact,
      removeContact,
      addDeal,
      editDeal,
      setDealStage,
      removeDeal,
      addActivity,
      toggleActivity,
      removeActivity,
      resetDemoData,
    ]
  );

  return <CRMContext.Provider value={value}>{children}</CRMContext.Provider>;
}

export function useCRM() {
  const ctx = useContext(CRMContext);
  if (!ctx) {
    throw new Error("useCRM must be used within a CRMProvider");
  }
  return ctx;
}
