"use client";

import React, { useMemo, useState } from "react";
import { Plus, Search, Eye, Pencil, Trash2, Building2 } from "lucide-react";
import { useCRM } from "@/context/crm-context";
import { useToast } from "@/context/toast-context";
import { getCompanyAssociations, getContactFullName } from "@/lib/crm-logic";
import { CompanyFormModal } from "@/components/companies/company-form-modal";
import { CompanyDetailModal } from "@/components/companies/company-detail-modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PageLoadingSkeleton } from "@/components/ui/loading-skeleton";
import type { Company, CompanyInput, Contact } from "@/types/crm";

export default function CompaniesPage() {
  const {
    state,
    isHydrated,
    bugFlags,
    addCompany,
    editCompany,
    removeCompany,
    editContact,
  } = useCRM();
  const { showToast } = useToast();

  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [viewingCompanyId, setViewingCompanyId] = useState<string | null>(null);
  const [deletingCompany, setDeletingCompany] = useState<Company | null>(null);

  const filteredCompanies = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return state.companies;
    return state.companies.filter((company) => {
      const haystack = [company.name, company.industry, company.website]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [state.companies, search]);

  const countsByCompanyId = useMemo(() => {
    const map = new Map<string, { contacts: number; deals: number }>();
    for (const company of state.companies) {
      map.set(company.id, { contacts: 0, deals: 0 });
    }
    for (const contact of state.contacts) {
      if (contact.companyId && map.has(contact.companyId)) {
        map.get(contact.companyId)!.contacts += 1;
      }
    }
    for (const deal of state.deals) {
      if (map.has(deal.companyId)) {
        map.get(deal.companyId)!.deals += 1;
      }
    }
    return map;
  }, [state.companies, state.contacts, state.deals]);

  const viewingCompany = useMemo(
    () => state.companies.find((c) => c.id === viewingCompanyId) ?? null,
    [state.companies, viewingCompanyId]
  );

  const viewingAssociations = useMemo(() => {
    if (!viewingCompany) return { contacts: [], deals: [] };
    return getCompanyAssociations(state, viewingCompany.id);
  }, [state, viewingCompany]);

  const deletingAssociations = useMemo(() => {
    if (!deletingCompany) return { contacts: [], deals: [] };
    return getCompanyAssociations(state, deletingCompany.id);
  }, [state, deletingCompany]);

  if (!isHydrated) {
    return <PageLoadingSkeleton />;
  }

  const deletingBlockedReason =
    !bugFlags.allowOrphanCompanyDelete &&
    deletingCompany &&
    (deletingAssociations.contacts.length > 0 ||
      deletingAssociations.deals.length > 0)
      ? `Cannot delete ${deletingCompany.name} while ${deletingAssociations.contacts.length} ${
          deletingAssociations.contacts.length === 1 ? "contact" : "contacts"
        } and ${deletingAssociations.deals.length} ${
          deletingAssociations.deals.length === 1 ? "deal" : "deals"
        } are still associated. Reassign, unlink, or delete them first.`
      : null;

  const handleOpenCreate = () => {
    setViewingCompanyId(null);
    setEditingCompany(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (company: Company) => {
    setViewingCompanyId(null);
    setEditingCompany(company);
    setFormOpen(true);
  };

  const handleFormSubmit = (input: CompanyInput) => {
    if (editingCompany) {
      const result = editCompany(editingCompany.id, input);
      if (result.ok) {
        showToast(`Updated ${result.data!.name}`);
      } else {
        showToast(result.error, "error");
      }
      return result;
    }

    const result = addCompany(input);
    if (result.ok) {
      showToast(`Created company ${result.data!.name}`);
    } else {
      showToast(result.error, "error");
    }
    return result;
  };

  const handleUnlinkContact = (contact: Contact) => {
    const result = editContact(contact.id, {
      firstName: contact.firstName,
      lastName: contact.lastName,
      email: contact.email,
      phone: contact.phone,
      companyId: null,
      jobTitle: contact.jobTitle,
      notes: contact.notes,
    });
    if (result.ok) {
      showToast(
        result.warning
          ? `Unlinked ${getContactFullName(contact)}. ${result.warning}`
          : `Unlinked ${getContactFullName(contact)} from company.`,
        "info"
      );
    } else {
      showToast(result.error, "error");
    }
  };

  const handleConfirmDelete = () => {
    if (!deletingCompany) return;
    const name = deletingCompany.name;
    const result = removeCompany(deletingCompany.id);
    if (result.ok) {
      showToast(`Deleted company ${name}`);
      if (viewingCompanyId === deletingCompany.id) {
        setViewingCompanyId(null);
      }
      setDeletingCompany(null);
    } else {
      showToast(result.error, "error");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900">
            Companies
          </h1>
          <p className="text-sm text-zinc-500">
            Track organisations and inspect their associated contacts and deals.
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenCreate}
          data-testid="company-create-button"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-zinc-800"
        >
          <Plus className="h-4 w-4" />
          New company
        </button>
      </div>

      {/* Search */}
      <div className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white p-3.5">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <label htmlFor="company-search" className="sr-only">
            Search companies
          </label>
          <input
            id="company-search"
            data-testid="company-search-input"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by company name, industry, or website..."
            className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-1.5 pr-3 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:bg-white focus:outline-none"
          />
        </div>
        {search.trim() !== "" && (
          <button
            type="button"
            onClick={() => setSearch("")}
            data-testid="company-clear-filters-button"
            className="rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
          >
            Clear
          </button>
        )}
      </div>

      {/* Companies Table */}
      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        {filteredCompanies.length === 0 ? (
          <div
            data-testid="company-empty-state"
            className="flex flex-col items-center justify-center px-6 py-14 text-center"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100 text-zinc-500">
              <Building2 className="h-5 w-5" />
            </div>
            <h2 className="mt-3 text-sm font-semibold text-zinc-900">
              {search.trim() ? "No matching companies" : "No companies yet"}
            </h2>
            <p className="mt-1 max-w-sm text-xs text-zinc-500">
              {search.trim()
                ? "Try a different company name or industry."
                : "Create your first company to organise contacts and deals."}
            </p>
            {!search.trim() && (
              <button
                type="button"
                onClick={handleOpenCreate}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Add company
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table
              data-testid="company-table"
              className="w-full border-collapse text-left text-sm"
            >
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-xs font-medium uppercase tracking-wider text-zinc-500">
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Industry</th>
                  <th className="px-4 py-3">Employees</th>
                  <th className="px-4 py-3">Contacts</th>
                  <th className="px-4 py-3">Deals</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredCompanies.map((company) => {
                  const counts = countsByCompanyId.get(company.id) ?? {
                    contacts: 0,
                    deals: 0,
                  };
                  return (
                    <tr
                      key={company.id}
                      data-testid={`company-row-${company.id}`}
                      className="transition hover:bg-zinc-50/80"
                    >
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => setViewingCompanyId(company.id)}
                          className="font-medium text-zinc-900 hover:underline"
                        >
                          {company.name}
                        </button>
                        {company.website && (
                          <p className="text-xs text-zinc-400">
                            {company.website.replace(/^https?:\/\//, "")}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-zinc-600">
                        {company.industry || (
                          <span className="text-zinc-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-zinc-600">
                        {company.employeeCount !== null ? (
                          company.employeeCount
                        ) : (
                          <span className="text-zinc-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-zinc-600">
                        <span data-testid={`company-contacts-count-${company.id}`}>
                          {counts.contacts}
                        </span>
                      </td>
                      <td className="px-4 py-3 tabular-nums text-zinc-600">
                        <span data-testid={`company-deals-count-${company.id}`}>
                          {counts.deals}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setViewingCompanyId(company.id)}
                            aria-label={`View ${company.name}`}
                            data-testid={`company-view-button-${company.id}`}
                            className="rounded-md p-1.5 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(company)}
                            aria-label={`Edit ${company.name}`}
                            data-testid={`company-edit-button-${company.id}`}
                            className="rounded-md p-1.5 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingCompany(company)}
                            aria-label={`Delete ${company.name}`}
                            data-testid={`company-delete-button-${company.id}`}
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

      <CompanyFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        initialCompany={editingCompany}
        onSubmit={handleFormSubmit}
      />

      <CompanyDetailModal
        company={viewingCompany}
        contacts={viewingAssociations.contacts}
        deals={viewingAssociations.deals}
        onClose={() => setViewingCompanyId(null)}
        onEdit={handleOpenEdit}
        onDelete={(c) => {
          setViewingCompanyId(null);
          setDeletingCompany(c);
        }}
        onUnlinkContact={handleUnlinkContact}
      />

      <ConfirmDialog
        open={Boolean(deletingCompany)}
        onClose={() => setDeletingCompany(null)}
        onConfirm={handleConfirmDelete}
        title="Delete company?"
        message={
          deletingCompany
            ? `Are you sure you want to permanently delete ${deletingCompany.name}?`
            : ""
        }
        confirmLabel="Delete company"
        confirmDisabled={Boolean(deletingBlockedReason)}
        blockedReason={deletingBlockedReason}
      />
    </div>
  );
}
