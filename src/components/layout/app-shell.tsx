"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Building2,
  Briefcase,
  CheckSquare,
  FlaskConical,
  RotateCcw,
  Menu,
  X,
  Layers,
  AlertTriangle,
} from "lucide-react";
import { useCRM } from "@/context/crm-context";
import { useToast } from "@/context/toast-context";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { state, isHydrated, activeBugCount, violations, violationCount, resetDemoData } =
    useCRM();
  const { showToast } = useToast();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);

  const navItems = [
    {
      href: "/dashboard",
      label: "Dashboard",
      testId: "nav-dashboard",
      icon: LayoutDashboard,
      count: null,
    },
    {
      href: "/contacts",
      label: "Contacts",
      testId: "nav-contacts",
      icon: Users,
      count: isHydrated ? state.contacts.length : null,
    },
    {
      href: "/companies",
      label: "Companies",
      testId: "nav-companies",
      icon: Building2,
      count: isHydrated ? state.companies.length : null,
    },
    {
      href: "/deals",
      label: "Deals",
      testId: "nav-deals",
      icon: Briefcase,
      count: isHydrated ? state.deals.length : null,
    },
    {
      href: "/activities",
      label: "Activities",
      testId: "nav-activities",
      icon: CheckSquare,
      count: isHydrated ? state.activities.length : null,
    },
    {
      href: "/bombadil",
      label: "Bombadil Lab",
      testId: "nav-bombadil",
      icon: FlaskConical,
      count:
        isHydrated && violationCount > 0
          ? violationCount
          : isHydrated && activeBugCount > 0
            ? activeBugCount
            : null,
      highlightViolation: isHydrated && violationCount > 0,
      highlightBadge: isHydrated && activeBugCount > 0 && violationCount === 0,
    },
  ];

  const handleConfirmReset = () => {
    resetDemoData();
    setResetDialogOpen(false);
    setMobileMenuOpen(false);
    showToast("Demo data restored to its initial state.", "info");
  };

  // The landing page is a standalone overview: no CRM sidebar or chrome.
  if (pathname === "/") {
    return (
      <div className="min-h-screen overflow-x-hidden bg-zinc-50 text-zinc-900">
        {children}
      </div>
    );
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <Link
          href="/"
          data-testid="nav-home"
          aria-label="MiniCRM home"
          onClick={() => setMobileMenuOpen(false)}
          className="flex h-14 items-center gap-2.5 border-b border-zinc-200 px-4 transition hover:bg-zinc-50"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900 text-white">
            <Layers className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <span className="block text-sm font-semibold tracking-tight text-zinc-900">
              MiniCRM
            </span>
            <span className="block text-[11px] text-zinc-500">
              Bombadil Testbed
            </span>
          </div>
        </Link>

        <nav aria-label="Main navigation" className="space-y-1 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                data-testid={item.testId}
                aria-current={active ? "page" : undefined}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-zinc-900 text-white"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {item.count !== null && (
                  <span
                    data-testid={
                      "highlightViolation" in item && item.highlightViolation
                        ? "nav-violation-badge"
                        : undefined
                    }
                    className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${
                      "highlightViolation" in item && item.highlightViolation
                        ? "bg-rose-100 font-semibold text-rose-700"
                        : "highlightBadge" in item && item.highlightBadge
                          ? "bg-amber-100 font-semibold text-amber-800"
                          : active
                            ? "bg-white/15 text-white"
                            : "bg-zinc-100 text-zinc-600"
                    }`}
                  >
                    {"highlightViolation" in item && item.highlightViolation
                      ? `${item.count} ${item.count === 1 ? "violation" : "violations"}`
                      : "highlightBadge" in item && item.highlightBadge
                        ? `${item.count} bug`
                        : item.count}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {isHydrated && violationCount > 0 && (
          <div
            data-testid="sidebar-violations"
            aria-live="polite"
            className="mx-3 mb-3 rounded-lg border border-rose-200 bg-rose-50 p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-rose-800">
                <AlertTriangle className="h-3.5 w-3.5" />
                Violations
              </span>
              <span
                data-testid="sidebar-violation-count"
                className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-white"
              >
                {violationCount}
              </span>
            </div>
            <ul className="mt-2 space-y-1">
              {violations.slice(0, 5).map((violation) => (
                <li key={violation.id}>
                  <Link
                    href="/bombadil"
                    data-testid={`sidebar-violation-${violation.id}`}
                    title={`${violation.rule} ${violation.detail}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-start gap-1.5 text-[11px] leading-4 text-rose-900 hover:underline"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
                    <span className="min-w-0 truncate font-mono">
                      {violation.name}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            {violationCount > 5 && (
              <p className="mt-1 text-[11px] text-rose-700">
                +{violationCount - 5} more in the lab
              </p>
            )}
          </div>
        )}
      </div>

      <div className="border-t border-zinc-200 p-3">
        <button
          type="button"
          onClick={() => setResetDialogOpen(true)}
          data-testid="reset-demo-data-button"
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset demo data
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen overflow-x-hidden bg-zinc-50 text-zinc-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-zinc-200 bg-white md:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Header + Drawer */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-zinc-200 bg-white px-4 md:hidden">
          <Link
            href="/"
            data-testid="mobile-home-link"
            aria-label="MiniCRM home"
            className="flex items-center gap-2"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900 text-white">
              <Layers className="h-4 w-4" />
            </div>
            <span className="text-sm font-semibold text-zinc-900">MiniCRM</span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            data-testid="mobile-menu-button"
            className="rounded-lg border border-zinc-200 p-1.5 text-zinc-700 hover:bg-zinc-50"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </header>

        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-30 bg-zinc-950/30 md:hidden"
            onClick={() => setMobileMenuOpen(false)}
          >
            <aside
              className="h-full w-64 bg-white shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              {sidebarContent}
            </aside>
          </div>
        )}

        <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 overflow-x-hidden px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      <ConfirmDialog
        open={resetDialogOpen}
        onClose={() => setResetDialogOpen(false)}
        onConfirm={handleConfirmReset}
        title="Reset demo data?"
        message="This will erase all your local changes and restore MiniCRM to its original seeded companies, contacts, deals, and activities."
        confirmLabel="Reset data"
        variant="danger"
      />
    </div>
  );
}
