"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  Users,
  Building2,
  Briefcase,
  PoundSterling,
  Trophy,
  XCircle,
  CheckCircle2,
  Circle,
  ArrowRight,
} from "lucide-react";
import { useCRM } from "@/context/crm-context";
import {
  formatCurrency,
  formatDate,
  getContactFullName,
} from "@/lib/crm-logic";
import { DEAL_STAGES } from "@/types/crm";
import { ActivityTypeBadge, StageBadge } from "@/components/ui/stage-badge";
import { PageLoadingSkeleton } from "@/components/ui/loading-skeleton";

export default function DashboardPage() {
  const { state, isHydrated, metrics } = useCRM();

  const contactsById = useMemo(
    () => new Map(state.contacts.map((c) => [c.id, c])),
    [state.contacts]
  );
  const dealsById = useMemo(
    () => new Map(state.deals.map((d) => [d.id, d])),
    [state.deals]
  );

  if (!isHydrated) {
    return <PageLoadingSkeleton />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900">
            Dashboard
          </h1>
          <p className="text-sm text-zinc-500">
            Live overview of contacts, companies, pipeline value, and activity.
          </p>
        </div>
        <div className="flex items-center gap-2 pt-2 sm:pt-0">
          <Link
            href="/deals"
            data-testid="dashboard-view-deals-link"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50"
          >
            Manage deals
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <section
        aria-label="Key metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-xs font-medium uppercase tracking-wider">
              Total Contacts
            </span>
            <Users className="h-4 w-4 text-zinc-400" />
          </div>
          <p
            data-testid="dashboard-total-contacts"
            className="mt-3 text-2xl font-semibold tabular-nums text-zinc-900"
          >
            {metrics.totalContacts}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            People across all companies
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-xs font-medium uppercase tracking-wider">
              Total Companies
            </span>
            <Building2 className="h-4 w-4 text-zinc-400" />
          </div>
          <p
            data-testid="dashboard-total-companies"
            className="mt-3 text-2xl font-semibold tabular-nums text-zinc-900"
          >
            {metrics.totalCompanies}
          </p>
          <p className="mt-1 text-xs text-zinc-500">Active organisations</p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-xs font-medium uppercase tracking-wider">
              Total Deals
            </span>
            <Briefcase className="h-4 w-4 text-zinc-400" />
          </div>
          <p
            data-testid="dashboard-total-deals"
            className="mt-3 text-2xl font-semibold tabular-nums text-zinc-900"
          >
            {metrics.totalDeals}
          </p>
          <p className="mt-1 text-xs text-zinc-500">All stages combined</p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-xs font-medium uppercase tracking-wider">
              Total Pipeline Value
            </span>
            <PoundSterling className="h-4 w-4 text-zinc-400" />
          </div>
          <p
            data-testid="dashboard-pipeline-value"
            className="mt-3 text-2xl font-semibold tabular-nums text-zinc-900"
          >
            {formatCurrency(metrics.totalPipelineValue)}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Open deals (Lead to Negotiation)
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-xs font-medium uppercase tracking-wider">
              Deals Won
            </span>
            <Trophy className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-3 flex items-baseline gap-2.5">
            <p
              data-testid="dashboard-deals-won"
              className="text-2xl font-semibold tabular-nums text-emerald-700"
            >
              {metrics.dealsWonCount}
            </p>
            <span
              data-testid="dashboard-deals-won-value"
              className="text-xs font-medium tabular-nums text-emerald-600"
            >
              {formatCurrency(metrics.dealsWonValue)}
            </span>
          </div>
          <p className="mt-1 text-xs text-zinc-500">Closed-won deals</p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-xs font-medium uppercase tracking-wider">
              Deals Lost
            </span>
            <XCircle className="h-4 w-4 text-rose-500" />
          </div>
          <div className="mt-3 flex items-baseline gap-2.5">
            <p
              data-testid="dashboard-deals-lost"
              className="text-2xl font-semibold tabular-nums text-rose-700"
            >
              {metrics.dealsLostCount}
            </p>
            <span
              data-testid="dashboard-deals-lost-value"
              className="text-xs font-medium tabular-nums text-rose-600"
            >
              {formatCurrency(metrics.dealsLostValue)}
            </span>
          </div>
          <p className="mt-1 text-xs text-zinc-500">Closed-lost deals</p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Stage Breakdown */}
        <section
          aria-label="Pipeline by stage"
          data-testid="dashboard-stage-breakdown"
          className="rounded-xl border border-zinc-200 bg-white p-5 lg:col-span-2"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-900">
              Deals by Stage
            </h2>
            <Link
              href="/deals"
              className="text-xs font-medium text-zinc-500 hover:text-zinc-900"
            >
              View all
            </Link>
          </div>
          <div className="mt-4 divide-y divide-zinc-100">
            {DEAL_STAGES.map((stage) => {
              const bucket = metrics.stageBreakdown[stage];
              return (
                <div
                  key={stage}
                  data-testid={`dashboard-stage-${stage.toLowerCase()}`}
                  className="flex items-center justify-between py-2.5 text-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <StageBadge stage={stage} />
                    <span className="text-xs text-zinc-500">
                      {bucket.count} {bucket.count === 1 ? "deal" : "deals"}
                    </span>
                  </div>
                  <span className="font-medium tabular-nums text-zinc-900">
                    {formatCurrency(bucket.value)}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Recent Activity */}
        <section
          aria-label="Recent activity"
          data-testid="dashboard-recent-activity"
          className="rounded-xl border border-zinc-200 bg-white p-5 lg:col-span-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-900">
              Recent Activity
            </h2>
            <Link
              href="/activities"
              className="text-xs font-medium text-zinc-500 hover:text-zinc-900"
            >
              View all
            </Link>
          </div>

          {metrics.recentActivities.length === 0 ? (
            <div className="mt-6 rounded-lg border border-dashed border-zinc-200 py-10 text-center">
              <p className="text-sm font-medium text-zinc-700">
                No recent activity yet
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Log calls, emails, meetings, or notes from the Activities page.
              </p>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-zinc-100">
              {metrics.recentActivities.map((activity) => {
                const contact = activity.contactId
                  ? contactsById.get(activity.contactId)
                  : undefined;
                const deal = activity.dealId
                  ? dealsById.get(activity.dealId)
                  : undefined;

                return (
                  <li
                    key={activity.id}
                    data-testid={`dashboard-activity-item-${activity.id}`}
                    className="flex items-start gap-3 py-3"
                  >
                    <div className="mt-0.5 shrink-0">
                      {activity.completed ? (
                        <CheckCircle2
                          className="h-4 w-4 text-emerald-600"
                          aria-label="Completed"
                        />
                      ) : (
                        <Circle
                          className="h-4 w-4 text-zinc-300"
                          aria-label="Open"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-sm font-medium ${
                            activity.completed
                              ? "text-zinc-400 line-through"
                              : "text-zinc-900"
                          }`}
                        >
                          {activity.title}
                        </span>
                        <ActivityTypeBadge type={activity.type} />
                      </div>
                      {activity.description && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-zinc-500">
                          {activity.description}
                        </p>
                      )}
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-500">
                        {contact && (
                          <span>Contact: {getContactFullName(contact)}</span>
                        )}
                        {deal && <span>Deal: {deal.name}</span>}
                        <span>{formatDate(activity.createdAt)}</span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
