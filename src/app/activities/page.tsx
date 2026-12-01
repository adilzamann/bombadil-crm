"use client";

import React, { useMemo, useState } from "react";
import {
  Plus,
  Search,
  CheckCircle2,
  Circle,
  Trash2,
  CheckSquare,
  User,
  Briefcase,
} from "lucide-react";
import { useCRM } from "@/context/crm-context";
import { useToast } from "@/context/toast-context";
import { formatDate, getContactFullName } from "@/lib/crm-logic";
import { ActivityFormModal } from "@/components/activities/activity-form-modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ActivityTypeBadge } from "@/components/ui/stage-badge";
import { PageLoadingSkeleton } from "@/components/ui/loading-skeleton";
import { ACTIVITY_TYPES, type Activity, type ActivityInput } from "@/types/crm";

export default function ActivitiesPage() {
  const {
    state,
    isHydrated,
    addActivity,
    toggleActivity,
    removeActivity,
  } = useCRM();
  const { showToast } = useToast();

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [formOpen, setFormOpen] = useState(false);
  const [deletingActivity, setDeletingActivity] = useState<Activity | null>(
    null
  );

  const contactsById = useMemo(
    () => new Map(state.contacts.map((c) => [c.id, c])),
    [state.contacts]
  );
  const dealsById = useMemo(
    () => new Map(state.deals.map((d) => [d.id, d])),
    [state.deals]
  );

  const filteredActivities = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...state.activities]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((activity) => {
        if (typeFilter !== "all" && activity.type !== typeFilter) return false;
        if (statusFilter === "open" && activity.completed) return false;
        if (statusFilter === "completed" && !activity.completed) return false;
        if (!query) return true;

        const contact = activity.contactId
          ? contactsById.get(activity.contactId)
          : undefined;
        const deal = activity.dealId
          ? dealsById.get(activity.dealId)
          : undefined;

        const haystack = [
          activity.title,
          activity.description,
          activity.type,
          contact ? getContactFullName(contact) : "",
          deal ? deal.name : "",
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(query);
      });
  }, [
    state.activities,
    contactsById,
    dealsById,
    search,
    typeFilter,
    statusFilter,
  ]);

  if (!isHydrated) {
    return <PageLoadingSkeleton />;
  }

  const hasActiveFilters =
    search.trim() !== "" || typeFilter !== "all" || statusFilter !== "all";

  const handleCreateSubmit = (input: ActivityInput) => {
    const result = addActivity(input);
    if (result.ok) {
      showToast(`Logged ${result.data!.type.toLowerCase()}: "${result.data!.title}"`);
    } else {
      showToast(result.error, "error");
    }
    return result;
  };

  const handleToggleCompleted = (activity: Activity) => {
    const result = toggleActivity(activity.id);
    if (result.ok) {
      showToast(
        result.data!.completed
          ? `Marked "${activity.title}" as completed`
          : `Reopened "${activity.title}"`,
        "info"
      );
    } else {
      showToast(result.error, "error");
    }
  };

  const handleConfirmDelete = () => {
    if (!deletingActivity) return;
    const title = deletingActivity.title;
    const result = removeActivity(deletingActivity.id);
    if (result.ok) {
      showToast(`Deleted activity "${title}"`);
    } else {
      showToast(result.error, "error");
    }
    setDeletingActivity(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900">
            Activities
          </h1>
          <p className="text-sm text-zinc-500">
            Log calls, emails, meetings, and notes linked to contacts and deals.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormOpen(true)}
          data-testid="activity-create-button"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-zinc-800"
        >
          <Plus className="h-4 w-4" />
          New activity
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-3.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <label htmlFor="activity-search" className="sr-only">
            Search activities
          </label>
          <input
            id="activity-search"
            data-testid="activity-search-input"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, notes, contact, or deal..."
            className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-1.5 pr-3 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="activity-type-filter" className="sr-only">
            Filter by activity type
          </label>
          <select
            id="activity-type-filter"
            data-testid="activity-type-filter"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm text-zinc-700 focus:border-zinc-900 focus:outline-none"
          >
            <option value="all">All types</option>
            {ACTIVITY_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>

          <label htmlFor="activity-status-filter" className="sr-only">
            Filter by status
          </label>
          <select
            id="activity-status-filter"
            data-testid="activity-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm text-zinc-700 focus:border-zinc-900 focus:outline-none"
          >
            <option value="all">All statuses</option>
            <option value="open">Open</option>
            <option value="completed">Completed</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setTypeFilter("all");
                setStatusFilter("all");
              }}
              data-testid="activity-clear-filters-button"
              className="rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Activities List */}
      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        {filteredActivities.length === 0 ? (
          <div
            data-testid="activity-empty-state"
            className="flex flex-col items-center justify-center px-6 py-14 text-center"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100 text-zinc-500">
              <CheckSquare className="h-5 w-5" />
            </div>
            <h2 className="mt-3 text-sm font-semibold text-zinc-900">
              {hasActiveFilters ? "No matching activities" : "No activities yet"}
            </h2>
            <p className="mt-1 max-w-sm text-xs text-zinc-500">
              {hasActiveFilters
                ? "Try clearing your filters or searching with different keywords."
                : "Log your first call, email, meeting, or note to keep track of follow-ups."}
            </p>
            {!hasActiveFilters && (
              <button
                type="button"
                onClick={() => setFormOpen(true)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Log activity
              </button>
            )}
          </div>
        ) : (
          <ul
            data-testid="activity-list"
            className="divide-y divide-zinc-100"
          >
            {filteredActivities.map((activity) => {
              const contact = activity.contactId
                ? contactsById.get(activity.contactId)
                : undefined;
              const deal = activity.dealId
                ? dealsById.get(activity.dealId)
                : undefined;

              return (
                <li
                  key={activity.id}
                  data-testid={`activity-row-${activity.id}`}
                  className="flex items-start gap-3.5 px-4 py-3.5 transition hover:bg-zinc-50/70"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleCompleted(activity)}
                    aria-pressed={activity.completed}
                    aria-label={
                      activity.completed
                        ? `Mark "${activity.title}" as open`
                        : `Mark "${activity.title}" as completed`
                    }
                    data-testid={`activity-complete-button-${activity.id}`}
                    className="mt-0.5 shrink-0 rounded-full p-0.5 text-zinc-400 transition hover:text-emerald-600"
                  >
                    {activity.completed ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>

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
                      {activity.completed && (
                        <span
                          data-testid={`activity-status-${activity.id}`}
                          className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700"
                        >
                          Completed
                        </span>
                      )}
                    </div>

                    {activity.description && (
                      <p className="mt-1 text-xs text-zinc-600">
                        {activity.description}
                      </p>
                    )}

                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500">
                      {contact && (
                        <span className="inline-flex items-center gap-1">
                          <User className="h-3 w-3 text-zinc-400" />
                          {getContactFullName(contact)}
                        </span>
                      )}
                      {deal && (
                        <span className="inline-flex items-center gap-1">
                          <Briefcase className="h-3 w-3 text-zinc-400" />
                          {deal.name}
                        </span>
                      )}
                      <span>Logged {formatDate(activity.createdAt)}</span>
                      {activity.completed && activity.completedAt && (
                        <span>
                          · Completed {formatDate(activity.completedAt)}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDeletingActivity(activity)}
                    aria-label={`Delete "${activity.title}"`}
                    data-testid={`activity-delete-button-${activity.id}`}
                    className="shrink-0 rounded-md p-1.5 text-zinc-400 transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <ActivityFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        contacts={state.contacts}
        deals={state.deals}
        onSubmit={handleCreateSubmit}
      />

      <ConfirmDialog
        open={Boolean(deletingActivity)}
        onClose={() => setDeletingActivity(null)}
        onConfirm={handleConfirmDelete}
        title="Delete activity?"
        message={
          deletingActivity
            ? `Are you sure you want to delete "${deletingActivity.title}"?`
            : ""
        }
        confirmLabel="Delete activity"
      />
    </div>
  );
}
