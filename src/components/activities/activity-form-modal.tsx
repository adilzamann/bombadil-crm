"use client";

import React, { useEffect, useState } from "react";
import { Modal } from "@/components/ui/modal";
import { getContactFullName } from "@/lib/crm-logic";
import {
  ACTIVITY_TYPES,
  type ActivityInput,
  type ActivityType,
  type Contact,
  type Deal,
} from "@/types/crm";

interface ActivityFormModalProps {
  open: boolean;
  onClose: () => void;
  contacts: Contact[];
  deals: Deal[];
  onSubmit: (input: ActivityInput) => { ok: boolean; error?: string };
}

export function ActivityFormModal({
  open,
  onClose,
  contacts,
  deals,
  onSubmit,
}: ActivityFormModalProps) {
  const [type, setType] = useState<ActivityType>("Call");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [contactId, setContactId] = useState("");
  const [dealId, setDealId] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setType("Call");
    setTitle("");
    setDescription("");
    setContactId("");
    setDealId("");
    setError(null);
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const result = onSubmit({
      type,
      title,
      description,
      contactId: contactId || null,
      dealId: dealId || null,
    });

    if (!result.ok) {
      setError(result.error ?? "Unable to create activity.");
      return;
    }

    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Log activity"
      description="Record a call, email, meeting, or note and optionally link it to a contact or deal."
      testId="activity-form-modal"
    >
      <form
        onSubmit={handleSubmit}
        data-testid="activity-form"
        className="space-y-4"
        noValidate
      >
        {error && (
          <div
            role="alert"
            data-testid="activity-form-error"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
          >
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="activity-type"
              className="block text-xs font-medium text-zinc-700"
            >
              Type <span className="text-rose-500">*</span>
            </label>
            <select
              id="activity-type"
              data-testid="activity-type-select"
              value={type}
              onChange={(e) => setType(e.target.value as ActivityType)}
              className="mt-1 block w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
            >
              {ACTIVITY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="activity-title"
              className="block text-xs font-medium text-zinc-700"
            >
              Title <span className="text-rose-500">*</span>
            </label>
            <input
              id="activity-title"
              data-testid="activity-title-input"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Follow-up call on pricing"
              className="mt-1 block w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="activity-description"
            className="block text-xs font-medium text-zinc-700"
          >
            Description
          </label>
          <textarea
            id="activity-description"
            data-testid="activity-description-input"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Key takeaways or next steps..."
            className="mt-1 block w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="activity-contact"
              className="block text-xs font-medium text-zinc-700"
            >
              Associated contact
            </label>
            <select
              id="activity-contact"
              data-testid="activity-contact-select"
              value={contactId}
              onChange={(e) => setContactId(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
            >
              <option value="">None</option>
              {contacts.map((contact) => (
                <option key={contact.id} value={contact.id}>
                  {getContactFullName(contact)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="activity-deal"
              className="block text-xs font-medium text-zinc-700"
            >
              Associated deal
            </label>
            <select
              id="activity-deal"
              data-testid="activity-deal-select"
              value={dealId}
              onChange={(e) => setDealId(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
            >
              <option value="">None</option>
              {deals.map((deal) => (
                <option key={deal.id} value={deal.id}>
                  {deal.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-zinc-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            data-testid="activity-form-cancel"
            className="rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            data-testid="activity-form-submit"
            className="rounded-lg bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-zinc-800"
          >
            Create activity
          </button>
        </div>
      </form>
    </Modal>
  );
}
