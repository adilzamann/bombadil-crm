"use client";

import React, { useState } from "react";
import { Copy, Check, FileCode2, Terminal } from "lucide-react";

const TABS = [
  {
    id: "properties",
    label: "1. Temporal Properties",
    description:
      "Rules exported from bombadil/minicrm.spec.ts that Bombadil verifies in every observed browser state.",
    code: `import { always, eventually, next, now } from "@antithesishq/bombadil";

// Invariant 1: Contact emails must be unique (case-insensitive)
export const uniqueContactEmails = always(() => {
  const s = crmSnapshot.current;
  return !s.loaded || (s.duplicateEmails?.length ?? 0) === 0;
});

// Invariant 4: A deal's contact belongs to the same company
export const dealContactMatchesCompany = always(() => {
  const s = crmSnapshot.current;
  return !s.loaded || (s.mismatchedDealContactIds?.length ?? 0) === 0;
});

// Invariant 5: Deal values cannot be negative
export const noNegativeDealValues = always(() => {
  const s = crmSnapshot.current;
  return !s.loaded || (s.negativeDealIds?.length ?? 0) === 0;
});

// Invariant 8: Dashboard DOM totals match underlying state
export const dashboardTotalsMatchState = always(() => {
  const s = crmSnapshot.current;
  const d = dashboardDom.current;
  if (!s.loaded || !d.visible) return true;
  return (
    d.totalContacts === s.totalContacts &&
    d.pipelineValue === s.expectedOpenPipeline &&
    d.dealsWon === s.expectedWonCount
  );
});

// Liveness: Toast notifications eventually disappear
export const toastsEventuallyDisappear = always(
  now(() => activeToastCount.current > 0).implies(
    eventually(() => activeToastCount.current === 0).within(8, "seconds")
  )
);`,
  },
  {
    id: "extractors",
    label: "2. State Extractors",
    description:
      "Extractors run inside Chromium after every action to observe both the rendered DOM and localStorage.",
    code: `import { extract } from "@antithesishq/bombadil/browser";

// Read live Dashboard KPI cards from stable data-testid attributes
const dashboardDom = extract((state) => {
  const el = state.document.querySelector('[data-testid="dashboard-total-contacts"]');
  if (!el) return { visible: false };

  const readNumber = (selector: string) =>
    Number.parseInt(
      (state.document.querySelector(selector)?.textContent ?? "").replace(/[^0-9-]/g, ""),
      10
    );

  return {
    visible: true,
    totalContacts: readNumber('[data-testid="dashboard-total-contacts"]'),
    pipelineValue: readNumber('[data-testid="dashboard-pipeline-value"]'),
    dealsWon: readNumber('[data-testid="dashboard-deals-won"]'),
  };
});`,
  },
  {
    id: "actions",
    label: "3. Action Generators",
    description:
      "Combine Bombadil's autonomous default clicks with weighted CRM-specific flows (like negative deals and duplicate emails).",
    code: `import { actions, weighted } from "@antithesishq/bombadil/browser";
import { defaultActions } from "@antithesishq/bombadil/browser/defaults";

const crmFocusedActions = actions(() => {
  const path = currentPath.current;
  if (path.startsWith("/contacts")) {
    return [
      submitContactScenario("unique"),
      submitContactScenario("dup-upper"), // probes Rule 1
    ];
  }
  if (path.startsWith("/deals")) {
    return [
      submitDealScenario("15000"),
      submitDealScenario("-500"),         // probes Rule 5
      moveFirstDealStage("Won"),
      moveFirstDealStage("Lost"),
    ];
  }
  return [];
});

export const crmActions = weighted([
  [4, safeDefaultActions],
  [3, crmNavigationActions],
  [5, crmFocusedActions],
]);`,
  },
  {
    id: "advanced",
    label: "4. Leaks, Viewport & Contextful",
    description:
      "Advanced Bombadil v0.8.0 patterns: noResourceLeak, SetViewport responsive checks, modal/toast bounds, and contextful temporal guarantees.",
    code: `import { noResourceLeak } from "@antithesishq/bombadil/browser/extras/resources";

// 1. Sliding-window resource leak detection (Manual 3.6.1)
export const noEventListenerLeak = noResourceLeak({
  metric: "js_event_listeners",
  growthLimit: 5000,
  windowMillis: 10_000,
});

// 2. Responsive layout fuzzing with SetViewport
const responsiveViewportActions = actions(() => [
  { SetViewport: { width: 375, height: 667 } },
  { SetViewport: { width: 768, height: 1024 } },
  { SetViewport: { width: 1280, height: 800 } },
]);
export const noHorizontalOverflow = always(() => horizontalOverflowPx.current <= 2);

// 3. Conditional keyboard action (.when + PressKey Escape)
const escapeModalAction = actions(() => [{ PressKey: { code: 27 } }]).when(
  () => openModalCount.current > 0
);

// 4. Contextful guarantee (Manual 3.7.4): closing over past input value
export const createdContactShowsNamedToast = always(() => {
  const entered = contactDraftName.current;
  const beforeContacts = crmSnapshot.current?.totalContacts ?? 0;

  return now(() => entered.length >= 3)
    .and(next(() => (crmSnapshot.current?.totalContacts ?? 0) > beforeContacts))
    .implies(
      eventually(() => toastTextCombined.current.includes(entered)).within(3, "seconds")
    );
});`,
  },
  {
    id: "cli",
    label: "5. CLI (Test, Fuzz & Shrink)",
    description:
      "Run real Antithesis Bombadil against localhost:3000 — test, swarm fuzz, shrink traces, or target any Bug Lab fault via ?bug=...",
    code: `# 1. Start MiniCRM locally
npm run dev

# 2. Clean run (headless or headed Chrome)
npm run test:bombadil
npm run test:bombadil:headed

# 3. Parallel swarm fuzzing (runs multiple workers with random action subsets)
npm run test:bombadil:fuzz

# 4. Catch an async double-submit race condition
npx bombadil browser test --headless --time-limit=20s --exit-on-violation \\
  --output-path bombadil-out --output-path-overwrite \\
  "http://localhost:3000/deals?bug=doubleSubmitDeals" bombadil/minicrm.spec.ts

# 5. Catch a window event-listener resource leak (graph it in inspect!)
npx bombadil browser test --headless --time-limit=25s --exit-on-violation \\
  --output-path bombadil-out --output-path-overwrite \\
  "http://localhost:3000/contacts?bug=leakModalKeyListener" bombadil/minicrm.spec.ts

# 6. Catch a multi-step bug (Won -> Lead) and SHRINK the trace to minimal steps!
npx bombadil browser test --headless --time-limit=25s --exit-on-violation \\
  --output-path bombadil-out --output-path-overwrite \\
  "http://localhost:3000/deals?bug=reopenWonDealInvalidStage" bombadil/minicrm.spec.ts
npm run test:bombadil:shrink
npm run test:bombadil:inspect`,
  },
] as const;

export function SpecViewer() {
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]["id"]>(
    "properties"
  );
  const [copied, setCopied] = useState(false);

  const current = TABS.find((t) => t.id === activeTab) ?? TABS[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(current.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50 px-3 py-2">
        <div className="flex flex-wrap items-center gap-1" role="tablist">
          {TABS.map((tab) => {
            const isSelected = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                data-testid={`spec-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                  isSelected
                    ? "bg-zinc-900 text-white"
                    : "text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-900"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleCopy}
          data-testid="spec-copy-button"
          className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Copy
            </>
          )}
        </button>
      </div>

      <div className="border-b border-zinc-100 bg-white px-4 py-2.5 text-xs text-zinc-600">
        <span className="inline-flex items-center gap-1.5">
          {activeTab === "cli" ? (
            <Terminal className="h-3.5 w-3.5 text-zinc-400" />
          ) : (
            <FileCode2 className="h-3.5 w-3.5 text-zinc-400" />
          )}
          {current.description}
        </span>
      </div>

      <pre className="overflow-x-auto bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-100">
        <code>{current.code}</code>
      </pre>
    </div>
  );
}
