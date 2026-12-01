"use client";

import React from "react";
import {
  Globe,
  Factory,
  Users,
  Briefcase,
  Unlink,
  Pencil,
  Trash2,
} from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { StageBadge } from "@/components/ui/stage-badge";
import { formatCurrency, getContactFullName } from "@/lib/crm-logic";
import type { Company, Contact, Deal } from "@/types/crm";

interface CompanyDetailModalProps {
  company: Company | null;
  contacts: Contact[];
  deals: Deal[];
  onClose: () => void;
  onEdit: (company: Company) => void;
  onDelete: (company: Company) => void;
  onUnlinkContact: (contact: Contact) => void;
}

export function CompanyDetailModal({
  company,
  contacts,
  deals,
  onClose,
  onEdit,
  onDelete,
  onUnlinkContact,
}: CompanyDetailModalProps) {
  if (!company) return null;

  return (
    <Modal
      open={Boolean(company)}
      onClose={onClose}
      title={company.name}
      description={company.industry || "Company overview"}
      testId="company-detail-modal"
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-3 rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-sm sm:grid-cols-3">
          <div className="flex items-center gap-2 text-zinc-700">
            <Globe className="h-4 w-4 shrink-0 text-zinc-400" />
            <span className="truncate" data-testid="company-detail-website">
              {company.website ? (
                <a
                  href={company.website}
                  target="_blank"
                  rel="noreferrer"
                  className="text-zinc-900 underline decoration-zinc-300 underline-offset-2 hover:decoration-zinc-700"
                >
                  {company.website.replace(/^https?:\/\//, "")}
                </a>
              ) : (
                "No website"
              )}
            </span>
          </div>
          <div className="flex items-center gap-2 text-zinc-700">
            <Factory className="h-4 w-4 shrink-0 text-zinc-400" />
            <span>{company.industry || "Unspecified"}</span>
          </div>
          <div className="flex items-center gap-2 text-zinc-700">
            <Users className="h-4 w-4 shrink-0 text-zinc-400" />
            <span>
              {company.employeeCount !== null
                ? `${company.employeeCount} employees`
                : "Size unknown"}
            </span>
          </div>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Notes
          </h3>
          <p className="mt-1.5 rounded-lg border border-zinc-200 bg-white p-3 text-sm text-zinc-700">
            {company.notes || "No notes recorded."}
          </p>
        </div>

        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
            <Users className="h-3.5 w-3.5" />
            Associated Contacts ({contacts.length})
          </h3>
          {contacts.length === 0 ? (
            <p className="mt-1.5 text-xs text-zinc-500">
              No contacts belong to this company.
            </p>
          ) : (
            <ul
              data-testid="company-detail-contacts"
              className="mt-2 divide-y divide-zinc-100 rounded-lg border border-zinc-200"
            >
              {contacts.map((contact) => (
                <li
                  key={contact.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-zinc-900">
                      {getContactFullName(contact)}
                    </p>
                    <p className="truncate text-xs text-zinc-500">
                      {contact.jobTitle
                        ? `${contact.jobTitle} · ${contact.email}`
                        : contact.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUnlinkContact(contact)}
                    data-testid={`company-unlink-contact-${contact.id}`}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-zinc-200 px-2 py-1 text-xs font-medium text-zinc-600 transition hover:bg-zinc-50 hover:text-zinc-900"
                  >
                    <Unlink className="h-3 w-3" />
                    Unlink
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
            <Briefcase className="h-3.5 w-3.5" />
            Associated Deals ({deals.length})
          </h3>
          {deals.length === 0 ? (
            <p className="mt-1.5 text-xs text-zinc-500">
              No deals are linked to this company.
            </p>
          ) : (
            <ul
              data-testid="company-detail-deals"
              className="mt-2 divide-y divide-zinc-100 rounded-lg border border-zinc-200"
            >
              {deals.map((deal) => (
                <li
                  key={deal.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-sm"
                >
                  <span className="truncate font-medium text-zinc-900">
                    {deal.name}
                  </span>
                  <div className="flex shrink-0 items-center gap-2.5">
                    <StageBadge stage={deal.stage} />
                    <span className="font-medium tabular-nums text-zinc-900">
                      {formatCurrency(deal.value)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-zinc-100 pt-4">
          <button
            type="button"
            onClick={() => onDelete(company)}
            data-testid="company-detail-delete-button"
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete company
          </button>
          <button
            type="button"
            onClick={() => onEdit(company)}
            data-testid="company-detail-edit-button"
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-800"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit company
          </button>
        </div>
      </div>
    </Modal>
  );
}
