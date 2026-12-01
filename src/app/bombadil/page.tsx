"use client";

import React, { useMemo } from "react";
import {
  FlaskConical,
  ShieldCheck,
  ShieldAlert,
  Bug,
  Sparkles,
  CheckCircle2,
  XCircle,
  Compass,
  Code2,
} from "lucide-react";
import { useCRM } from "@/context/crm-context";
import { useToast } from "@/context/toast-context";
import { BUG_CATALOG, evaluateInvariants } from "@/lib/bug-lab";
import { LiveExplorer } from "@/components/bombadil/live-explorer";
import { SpecViewer } from "@/components/bombadil/spec-viewer";
import { PageLoadingSkeleton } from "@/components/ui/loading-skeleton";

export default function BombadilLabPage() {
  const {
    state,
    isHydrated,
    metrics,
    bugFlags,
    activeBugCount,
    lastSideEffectViolation,
    leakedListenerCount,
    toggleBug,
    clearAllBugs,
  } = useCRM();
  const { showToast } = useToast();

  const invariants = useMemo(
    () =>
      evaluateInvariants(state, metrics, {
        sideEffectViolation: lastSideEffectViolation,
        leakedListenerCount,
      }),
    [state, metrics, lastSideEffectViolation, leakedListenerCount]
  );

  if (!isHydrated) {
    return <PageLoadingSkeleton />;
  }

  const passedCount = invariants.filter((i) => i.passed).length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-zinc-600">
            <FlaskConical className="h-3 w-3 text-zinc-900" />
            Interactive Walkthrough
          </div>
          <h1 className="mt-2 text-xl font-semibold tracking-tight text-zinc-900">
            Bombadil Testing Lab
          </h1>
          <p className="mt-0.5 max-w-2xl text-sm text-zinc-500">
            See property-based browser testing in play. Toggle a deliberate bug,
            run the autonomous explorer, and inspect the real{" "}
            <code className="rounded bg-zinc-200/70 px-1 py-0.5 font-mono text-xs text-zinc-800">
              bombadil/minicrm.spec.ts
            </code>{" "}
            specification.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div
            data-testid="bombadil-invariant-summary"
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
              passedCount === invariants.length
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {passedCount === invariants.length ? (
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
            ) : (
              <ShieldAlert className="h-4 w-4 text-rose-600" />
            )}
            {passedCount}/{invariants.length} invariants holding
          </div>
        </div>
      </div>

      {/* Step 1: How Bombadil Works */}
      <section aria-label="How Bombadil works" className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-zinc-900 text-[11px] font-semibold text-white">
            1
          </span>
          <h2 className="text-sm font-semibold text-zinc-900">
            How Property-Based Browser Testing Differs from E2E Scripts
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-zinc-200 bg-white p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900">
              <Compass className="h-4 w-4 text-zinc-500" />
              Autonomous Exploration
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
              Instead of scripting one happy path, Bombadil clicks, fills forms,
              switches stages, and reloads pages in unexpected orders to explore
              deep state combinations.
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900">
              <ShieldCheck className="h-4 w-4 text-zinc-500" />
              Temporal Invariants
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
              You write rules that must{" "}
              <code className="font-mono text-[11px] text-zinc-900">always</code>{" "}
              hold (no duplicate emails, no negative deals, accurate KPIs) or{" "}
              <code className="font-mono text-[11px] text-zinc-900">
                eventually
              </code>{" "}
              occur (toasts dismiss).
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900">
              <Sparkles className="h-4 w-4 text-zinc-500" />
              Actionable Counterexamples
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
              When a property breaks, Bombadil halts with the exact trace and
              screenshots so you can inspect, replay, and verify your fix.
            </p>
          </div>
        </div>
      </section>

      {/* Step 2: Controlled Bug Injection Lab */}
      <section aria-label="Controlled bug lab" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-zinc-900 text-[11px] font-semibold text-white">
              2
            </span>
            <h2 className="text-sm font-semibold text-zinc-900">
              Controlled Bug Lab{" "}
              <span className="font-normal text-zinc-500">
                (all bugs start OFF — flip one ON to test discovery)
              </span>
            </h2>
          </div>

          {activeBugCount > 0 && (
            <button
              type="button"
              onClick={() => {
                clearAllBugs();
                showToast("All deliberate bugs turned off.", "info");
              }}
              data-testid="bug-lab-clear-all"
              className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              Disable all ({activeBugCount})
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {BUG_CATALOG.map((bug) => {
            const enabled = bugFlags[bug.id];
            return (
              <div
                key={bug.id}
                className={`flex items-start justify-between gap-3 rounded-xl border p-4 transition ${
                  enabled
                    ? "border-amber-300 bg-amber-50/70"
                    : "border-zinc-200 bg-white"
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Bug
                      className={`h-3.5 w-3.5 shrink-0 ${
                        enabled ? "text-amber-700" : "text-zinc-400"
                      }`}
                    />
                    <span className="text-sm font-medium text-zinc-900">
                      {bug.title}
                    </span>
                    <span className="rounded-full border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600">
                      {bug.category}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-600">{bug.summary}</p>
                  <p className="text-[11px] text-zinc-500">
                    Breaks Rule #{bug.invariantNumber} ({bug.invariantName}) ·
                    CLI URL:{" "}
                    <code className="rounded bg-zinc-100 px-1 py-0.5 font-mono text-[10px] text-zinc-700">
                      {bug.cliPath}
                    </code>
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  aria-label={`Toggle bug: ${bug.title}`}
                  data-testid={`bug-toggle-${bug.id}`}
                  onClick={() => {
                    toggleBug(bug.id);
                    showToast(
                      enabled
                        ? `Disabled bug: ${bug.title}`
                        : `Injected bug: ${bug.title}`,
                      enabled ? "info" : "error"
                    );
                  }}
                  className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors ${
                    enabled ? "bg-amber-600" : "bg-zinc-200"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                      enabled ? "translate-x-5" : "translate-x-0.5"
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Step 3: Live Explorer + Real-Time Invariant Monitor */}
      <section aria-label="Live exploration and invariant monitor" className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-zinc-900 text-[11px] font-semibold text-white">
            3
          </span>
          <h2 className="text-sm font-semibold text-zinc-900">
            Watch Bombadil-Style Exploration & Live Invariants
          </h2>
        </div>

        <LiveExplorer invariants={invariants} />

        {/* Live 10-Invariant Board */}
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
            <div>
              <h3 className="text-sm font-semibold text-zinc-900">
                Live Invariant Monitor ({invariants.length} Properties)
              </h3>
              <p className="text-xs text-zinc-500">
                Evaluated continuously against current MiniCRM state, async
                races, and leaked listeners.
              </p>
            </div>
            <span className="text-xs font-medium tabular-nums text-zinc-500">
              {passedCount} passing · {invariants.length - passedCount} failing
            </span>
          </div>

          <div
            data-testid="live-invariant-list"
            className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2"
          >
            {invariants.map((inv) => (
              <div
                key={inv.id}
                data-testid={`invariant-card-${inv.id}`}
                className={`flex items-start gap-2.5 rounded-lg border p-3 text-xs ${
                  inv.passed
                    ? "border-zinc-200 bg-zinc-50/50"
                    : "border-rose-300 bg-rose-50"
                }`}
              >
                {inv.passed ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-zinc-900">
                      #{inv.number} {inv.name}
                    </span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                        inv.passed
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-rose-200 text-rose-900"
                      }`}
                    >
                      {inv.passed ? "Pass" : "Violated"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-zinc-600">{inv.rule}</p>
                  <p
                    className={`mt-1 text-[11px] ${
                      inv.passed ? "text-zinc-500" : "font-medium text-rose-800"
                    }`}
                  >
                    {inv.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Step 4: Real Bombadil Spec & CLI */}
      <section aria-label="Real Bombadil specification" className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-zinc-900 text-[11px] font-semibold text-white">
            4
          </span>
          <h2 className="flex items-center gap-1.5 text-sm font-semibold text-zinc-900">
            <Code2 className="h-4 w-4 text-zinc-500" />
            Real Antithesis Bombadil Specification (
            <code className="font-mono text-xs">bombadil/minicrm.spec.ts</code>)
          </h2>
        </div>

        <SpecViewer />
      </section>
    </div>
  );
}
