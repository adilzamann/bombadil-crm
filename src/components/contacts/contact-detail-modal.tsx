"use client";

import React from "react";
import {
  Mail,
  Phone,
  Building2,
  Briefcase,
  Calendar,
  Pencil,
  Trash2,
} from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { ActivityTypeBadge, StageBadge } from "@/components/ui/stage-badge";
import {
  formatCurrency,
  formatDate,
  getContactFullName,
} from "@/lib/crm-logic";
import type { Activity, Company, Contact, Deal } from "@/types/crm";

interface ContactDetailModalProps {
  contact: Contact | null;
  company: Company | null;
  deals: Deal[];
  activities: Activity[];
  onClose: () => void;
  onEdit: (contact: Contact) => void;
  onDelete: (contact: Contact) => void;
}

export function ContactDetailModal({
  contact,
  company,
  deals,
  activities,
  onClose,
  onEdit,
  onDelete,
}: ContactDetailModalProps) {
  if (!contact) return null;

  return (
    <Modal
      open={Boolean(contact)}
      onClose={onClose}
      title={getContactFullName(contact)}
      description={contact.jobTitle || "Contact profile"}
      testId="contact-detail-modal"
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-3 rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-sm sm:grid-cols-2">
          <div className="flex items-center gap-2 text-zinc-700">
            <Mail className="h-4 w-4 shrink-0 text-zinc-400" />
            <span className="truncate" data-testid="contact-detail-email">
              {contact.email}
            </span>
          </div>
          <div className="flex items-center gap-2 text-zinc-700">
            <Phone className="h-4 w-4 shrink-0 text-zinc-400" />
            <span data-testid="contact-detail-phone">
              {contact.phone || "No phone"}
            </span>
          </div>
          <div className="flex items-center gap-2 text-zinc-700">
            <Building2 className="h-4 w-4 shrink-0 text-zinc-400" />
            <span data-testid="contact-detail-company">
              {company ? company.name : "No company"}
            </span>
          </div>
          <div className="flex items-center gap-2 text-zinc-700">
            <Calendar className="h-4 w-4 shrink-0 text-zinc-400" />
            <span>Added {formatDate(contact.createdAt)}</span>
          </div>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Notes
          </h3>
          <p
            data-testid="contact-detail-notes"
            className="mt-1.5 rounded-lg border border-zinc-200 bg-white p-3 text-sm text-zinc-700"
          >
            {contact.notes || "No notes recorded."}
          </p>
        </div>

        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
            <Briefcase className="h-3.5 w-3.5" />
            Associated Deals ({deals.length})
          </h3>
          {deals.length === 0 ? (
            <p className="mt-1.5 text-xs text-zinc-500">
              No deals linked to this contact.
            </p>
          ) : (
            <ul
              data-testid="contact-detail-deals"
              className="mt-2 divide-y divide-zinc-100 rounded-lg border border-zinc-200"
            >
              {deals.map((deal) => (
                <li
                  key={deal.id}
                  className="flex items-center justify-between px-3 py-2 text-sm"
                >
                  <div>
                    <p className="font-medium text-zinc-900">{deal.name}</p>
                    <p className="text-xs text-zinc-500">
                      Close: {formatDate(deal.expectedCloseDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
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

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Associated Activities ({activities.length})
          </h3>
          {activities.length === 0 ? (
            <p className="mt-1.5 text-xs text-zinc-500">
              No activities linked to this contact.
            </p>
          ) : (
            <ul
              data-testid="contact-detail-activities"
              className="mt-2 divide-y divide-zinc-100 rounded-lg border border-zinc-200"
            >
              {activities.map((activity) => (
                <li
                  key={activity.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <p
                      className={`truncate font-medium ${
                        activity.completed
                          ? "text-zinc-400 line-through"
                          : "text-zinc-900"
                      }`}
                    >
                      {activity.title}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {formatDate(activity.createdAt)}
                    </p>
                  </div>
                  <ActivityTypeBadge type={activity.type} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-zinc-100 pt-4">
          <button
            type="button"
            onClick={() => onDelete(contact)}
            data-testid="contact-detail-delete-button"
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete contact
          </button>
          <button
            type="button"
            onClick={() => onEdit(contact)}
            data-testid="contact-detail-edit-button"
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-800"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit contact
          </button>
        </div>
      </div>
    </Modal>
  );
}
