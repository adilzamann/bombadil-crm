"use client";

import React, { useMemo, useState } from "react";
import { Plus, Search, Eye, Pencil, Trash2, Users } from "lucide-react";
import { useCRM } from "@/context/crm-context";
import { useToast } from "@/context/toast-context";
import { formatDate, getContactFullName } from "@/lib/crm-logic";
import { ContactFormModal } from "@/components/contacts/contact-form-modal";
import { ContactDetailModal } from "@/components/contacts/contact-detail-modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PageLoadingSkeleton } from "@/components/ui/loading-skeleton";
import type { Contact, ContactInput } from "@/types/crm";

export default function ContactsPage() {
  const { state, isHydrated, addContact, editContact, removeContact } = useCRM();
  const { showToast } = useToast();

  const [search, setSearch] = useState("");
  const [companyFilter, setCompanyFilter] = useState<string>("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [viewingContactId, setViewingContactId] = useState<string | null>(null);
  const [deletingContact, setDeletingContact] = useState<Contact | null>(null);

  const companiesById = useMemo(
    () => new Map(state.companies.map((c) => [c.id, c])),
    [state.companies]
  );

  const filteredContacts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return state.contacts.filter((contact) => {
      if (companyFilter === "none" && contact.companyId !== null) {
        return false;
      }
      if (
        companyFilter !== "all" &&
        companyFilter !== "none" &&
        contact.companyId !== companyFilter
      ) {
        return false;
      }
      if (!query) return true;
      const companyName = contact.companyId
        ? (companiesById.get(contact.companyId)?.name ?? "")
        : "";
      const haystack = [
        contact.firstName,
        contact.lastName,
        contact.email,
        contact.phone,
        contact.jobTitle,
        companyName,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [state.contacts, companiesById, search, companyFilter]);

  const viewingContact = useMemo(
    () => state.contacts.find((c) => c.id === viewingContactId) ?? null,
    [state.contacts, viewingContactId]
  );

  const viewingCompany = viewingContact?.companyId
    ? (companiesById.get(viewingContact.companyId) ?? null)
    : null;

  const viewingDeals = useMemo(
    () =>
      viewingContact
        ? state.deals.filter((d) => d.contactId === viewingContact.id)
        : [],
    [state.deals, viewingContact]
  );

  const viewingActivities = useMemo(
    () =>
      viewingContact
        ? state.activities.filter((a) => a.contactId === viewingContact.id)
        : [],
    [state.activities, viewingContact]
  );

  if (!isHydrated) {
    return <PageLoadingSkeleton />;
  }

  const hasActiveFilters = search.trim() !== "" || companyFilter !== "all";

  const handleOpenCreate = () => {
    setViewingContactId(null);
    setEditingContact(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (contact: Contact) => {
    setViewingContactId(null);
    setEditingContact(contact);
    setFormOpen(true);
  };

  const handleFormSubmit = (input: ContactInput) => {
    if (editingContact) {
      const result = editContact(editingContact.id, input);
      if (result.ok) {
        showToast(
          result.warning
            ? `Contact updated. ${result.warning}`
            : `Updated ${getContactFullName(result.data!)}`,
          result.warning ? "info" : "success"
        );
      } else {
        showToast(result.error, "error");
      }
      return result;
    }

    const result = addContact(input);
    if (result.ok) {
      showToast(`Created contact ${getContactFullName(result.data!)}`);
    } else {
      showToast(result.error, "error");
    }
    return result;
  };

  const handleConfirmDelete = () => {
    if (!deletingContact) return;
    const name = getContactFullName(deletingContact);
    const result = removeContact(deletingContact.id);
    if (result.ok) {
      showToast(`Deleted contact ${name}`);
      if (viewingContactId === deletingContact.id) {
        setViewingContactId(null);
      }
    } else {
      showToast(result.error, "error");
    }
    setDeletingContact(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900">
            Contacts
          </h1>
          <p className="text-sm text-zinc-500">
            Manage people, emails, and company relationships.
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenCreate}
          data-testid="contact-create-button"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-zinc-800"
        >
          <Plus className="h-4 w-4" />
          New contact
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-3.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <label htmlFor="contact-search" className="sr-only">
            Search contacts
          </label>
          <input
            id="contact-search"
            data-testid="contact-search-input"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, title, or company..."
            className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-1.5 pr-3 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="contact-company-filter" className="sr-only">
            Filter by company
          </label>
          <select
            id="contact-company-filter"
            data-testid="contact-company-filter"
            value={companyFilter}
            onChange={(e) => setCompanyFilter(e.target.value)}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm text-zinc-700 focus:border-zinc-900 focus:outline-none"
          >
            <option value="all">All companies</option>
            <option value="none">No company</option>
            {state.companies.map((company) => (
              <option key={company.id} value={company.id}>
                {company.name}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCompanyFilter("all");
              }}
              data-testid="contact-clear-filters-button"
              className="rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Contacts Table */}
      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        {filteredContacts.length === 0 ? (
          <div
            data-testid="contact-empty-state"
            className="flex flex-col items-center justify-center px-6 py-14 text-center"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100 text-zinc-500">
              <Users className="h-5 w-5" />
            </div>
            <h2 className="mt-3 text-sm font-semibold text-zinc-900">
              {hasActiveFilters ? "No matching contacts" : "No contacts yet"}
            </h2>
            <p className="mt-1 max-w-sm text-xs text-zinc-500">
              {hasActiveFilters
                ? "Try adjusting your search query or selected company filter."
                : "Create your first contact to start tracking relationships and deals."}
            </p>
            {!hasActiveFilters && (
              <button
                type="button"
                onClick={handleOpenCreate}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Add contact
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table
              data-testid="contact-table"
              className="w-full border-collapse text-left text-sm"
            >
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-xs font-medium uppercase tracking-wider text-zinc-500">
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Job title</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredContacts.map((contact) => {
                  const company = contact.companyId
                    ? companiesById.get(contact.companyId)
                    : undefined;
                  return (
                    <tr
                      key={contact.id}
                      data-testid={`contact-row-${contact.id}`}
                      className="transition hover:bg-zinc-50/80"
                    >
                      <td className="px-4 py-3 font-medium text-zinc-900">
                        <button
                          type="button"
                          onClick={() => setViewingContactId(contact.id)}
                          className="text-left hover:underline"
                        >
                          {getContactFullName(contact)}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-zinc-600">
                        {contact.email}
                      </td>
                      <td className="px-4 py-3 text-zinc-600">
                        {company ? (
                          company.name
                        ) : (
                          <span className="text-zinc-400">No company</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-zinc-600">
                        {contact.jobTitle || (
                          <span className="text-zinc-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-500">
                        {formatDate(contact.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setViewingContactId(contact.id)}
                            aria-label={`View ${getContactFullName(contact)}`}
                            data-testid={`contact-view-button-${contact.id}`}
                            className="rounded-md p-1.5 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(contact)}
                            aria-label={`Edit ${getContactFullName(contact)}`}
                            data-testid={`contact-edit-button-${contact.id}`}
                            className="rounded-md p-1.5 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingContact(contact)}
                            aria-label={`Delete ${getContactFullName(contact)}`}
                            data-testid={`contact-delete-button-${contact.id}`}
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

      <ContactFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        companies={state.companies}
        initialContact={editingContact}
        onSubmit={handleFormSubmit}
      />

      <ContactDetailModal
        contact={viewingContact}
        company={viewingCompany}
        deals={viewingDeals}
        activities={viewingActivities}
        onClose={() => setViewingContactId(null)}
        onEdit={handleOpenEdit}
        onDelete={(c) => {
          setViewingContactId(null);
          setDeletingContact(c);
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingContact)}
        onClose={() => setDeletingContact(null)}
        onConfirm={handleConfirmDelete}
        title="Delete contact?"
        message={
          deletingContact
            ? `Are you sure you want to delete ${getContactFullName(deletingContact)}? Any linked deals or activities will remain but will no longer reference this contact.`
            : ""
        }
        confirmLabel="Delete contact"
      />
    </div>
  );
}
