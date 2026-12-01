"use client";

import React, { useMemo, useState } from "react";
import { Plus, Search, Pencil, Trash2, Briefcase } from "lucide-react";
import { useCRM } from "@/context/crm-context";
import { useToast } from "@/context/toast-context";
import {
  formatCurrency,
  formatDate,
  getContactFullName,
} from "@/lib/crm-logic";
import { DealFormModal } from "@/components/deals/deal-form-modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PageLoadingSkeleton } from "@/components/ui/loading-skeleton";
import { DEAL_STAGES, type Deal, type DealInput, type DealStage } from "@/types/crm";

export default function DealsPage() {
  const { state, isHydrated, addDeal, editDeal, setDealStage, removeDeal } =
    useCRM();
  const { showToast } = useToast();

  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState<string>("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editingDeal, setEditingDeal] = useState<Deal | null>(null);
  const [deletingDeal, setDeletingDeal] = useState<Deal | null>(null);

  const companiesById = useMemo(
    () => new Map(state.companies.map((c) => [c.id, c])),
    [state.companies]
  );
  const contactsById = useMemo(
    () => new Map(state.contacts.map((c) => [c.id, c])),
    [state.contacts]
  );

  const filteredDeals = useMemo(() => {
    const query = search.trim().toLowerCase();
    return state.deals.filter((deal) => {
      if (stageFilter !== "all" && deal.stage !== stageFilter) {
        return false;
      }
      if (!query) return true;
      const companyName = companiesById.get(deal.companyId)?.name ?? "";
      const contact = deal.contactId ? contactsById.get(deal.contactId) : null;
      const contactName = contact ? getContactFullName(contact) : "";
      const haystack = [deal.name, deal.stage, companyName, contactName]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [state.deals, companiesById, contactsById, search, stageFilter]);

  const filteredTotalValue = useMemo(
    () => filteredDeals.reduce((sum, deal) => sum + deal.value, 0),
    [filteredDeals]
  );

  if (!isHydrated) {
    return <PageLoadingSkeleton />;
  }

  const hasActiveFilters = search.trim() !== "" || stageFilter !== "all";

  const handleOpenCreate = () => {
    setEditingDeal(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (deal: Deal) => {
    setEditingDeal(deal);
    setFormOpen(true);
  };

  const handleFormSubmit = (input: DealInput) => {
    if (editingDeal) {
      const result = editDeal(editingDeal.id, input);
      if (result.ok) {
        showToast(`Updated deal "${result.data!.name}"`);
      } else {
        showToast(result.error, "error");
      }
      return result;
    }

    const result = addDeal(input);
    if (result.ok) {
      showToast(`Created deal "${result.data!.name}"`);
    } else {
      showToast(result.error, "error");
    }
    return result;
  };

  const handleInlineStageChange = (deal: Deal, nextStage: DealStage) => {
    const result = setDealStage(deal.id, nextStage);
    if (result.ok) {
      showToast(`Moved "${deal.name}" to ${nextStage}`, "info");
    } else {
      showToast(result.error, "error");
    }
  };

  const handleConfirmDelete = () => {
    if (!deletingDeal) return;
    const name = deletingDeal.name;
    const result = removeDeal(deletingDeal.id);
    if (result.ok) {
      showToast(`Deleted deal "${name}"`);
    } else {
      showToast(result.error, "error");
    }
    setDeletingDeal(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900">
            Deals
          </h1>
          <p className="text-sm text-zinc-500">
            Track opportunities, update deal stages, and monitor pipeline value.
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenCreate}
          data-testid="deal-create-button"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-zinc-800"
        >
          <Plus className="h-4 w-4" />
          New deal
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-3.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <label htmlFor="deal-search" className="sr-only">
            Search deals
          </label>
          <input
            id="deal-search"
            data-testid="deal-search-input"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by deal name, company, or contact..."
            className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-1.5 pr-3 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="deal-stage-filter" className="sr-only">
            Filter by stage
          </label>
          <select
            id="deal-stage-filter"
            data-testid="deal-stage-filter"
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm text-zinc-700 focus:border-zinc-900 focus:outline-none"
          >
            <option value="all">All stages</option>
            {DEAL_STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {stage}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStageFilter("all");
              }}
              data-testid="deal-clear-filters-button"
              className="rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
            >
              Clear
            </button>
          )}

          <div className="ml-auto hidden items-center gap-1.5 rounded-lg bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-600 sm:flex">
            <span>{filteredDeals.length} shown</span>
            <span className="text-zinc-300">·</span>
            <span
              data-testid="deal-filtered-total"
              className="font-semibold tabular-nums text-zinc-900"
            >
              {formatCurrency(filteredTotalValue)}
            </span>
          </div>
        </div>
      </div>

      {/* Deals Table */}
      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        {filteredDeals.length === 0 ? (
          <div
            data-testid="deal-empty-state"
            className="flex flex-col items-center justify-center px-6 py-14 text-center"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100 text-zinc-500">
              <Briefcase className="h-5 w-5" />
            </div>
            <h2 className="mt-3 text-sm font-semibold text-zinc-900">
              {hasActiveFilters ? "No matching deals" : "No deals yet"}
            </h2>
            <p className="mt-1 max-w-sm text-xs text-zinc-500">
              {hasActiveFilters
                ? "Try clearing the search query or selecting another stage."
                : "Create your first deal to start building your sales pipeline."}
            </p>
            {!hasActiveFilters && (
              <button
                type="button"
                onClick={handleOpenCreate}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Add deal
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table
              data-testid="deal-table"
              className="w-full border-collapse text-left text-sm"
            >
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-xs font-medium uppercase tracking-wider text-zinc-500">
                  <th className="px-4 py-3">Deal</th>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Value</th>
                  <th className="px-4 py-3">Stage</th>
                  <th className="px-4 py-3">Expected close</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredDeals.map((deal) => {
                  const company = companiesById.get(deal.companyId);
                  const contact = deal.contactId
                    ? contactsById.get(deal.contactId)
                    : undefined;
                  return (
                    <tr
                      key={deal.id}
                      data-testid={`deal-row-${deal.id}`}
                      className="transition hover:bg-zinc-50/80"
                    >
                      <td className="px-4 py-3">
                        <p className="font-medium text-zinc-900">{deal.name}</p>
                        <p className="text-[11px] text-zinc-400">
                          Created {formatDate(deal.createdAt)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-zinc-700">
                        {company ? (
                          company.name
                        ) : (
                          <span className="text-zinc-400">Unknown company</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-zinc-600">
                        {contact ? (
                          getContactFullName(contact)
                        ) : (
                          <span className="text-zinc-400">Unassigned</span>
                        )}
                      </td>
                      <td
                        data-testid={`deal-value-${deal.id}`}
                        className="px-4 py-3 font-medium tabular-nums text-zinc-900"
                      >
                        {formatCurrency(deal.value)}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          id={`stage-select-${deal.id}`}
                          aria-label={`Stage for ${deal.name}`}
                          data-testid={`deal-stage-select-${deal.id}`}
                          value={deal.stage}
                          onChange={(e) =>
                            handleInlineStageChange(
                              deal,
                              e.target.value as DealStage
                            )
                          }
                          className="rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs font-medium text-zinc-800 focus:border-zinc-900 focus:outline-none"
                        >
                          {DEAL_STAGES.map((stage) => (
                            <option key={stage} value={stage}>
                              {stage}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-500">
                        {formatDate(deal.expectedCloseDate)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(deal)}
                            aria-label={`Edit ${deal.name}`}
                            data-testid={`deal-edit-button-${deal.id}`}
                            className="rounded-md p-1.5 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingDeal(deal)}
                            aria-label={`Delete ${deal.name}`}
                            data-testid={`deal-delete-button-${deal.id}`}
                            className="rounded-md p-1.5 text-zinc-500 transition hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <DealFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        companies={state.companies}
        contacts={state.contacts}
        initialDeal={editingDeal}
        onSubmit={handleFormSubmit}
      />

      <ConfirmDialog
        open={Boolean(deletingDeal)}
        onClose={() => setDeletingDeal(null)}
        onConfirm={handleConfirmDelete}
        title="Delete deal?"
        message={
          deletingDeal
            ? `Are you sure you want to delete "${deletingDeal.name}"? Linked activities will remain without a deal reference.`
            : ""
        }
        confirmLabel="Delete deal"
      />
    </div>
  );
}
