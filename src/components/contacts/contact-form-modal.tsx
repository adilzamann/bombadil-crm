"use client";

import React, { useEffect, useState } from "react";
import { Modal } from "@/components/ui/modal";
import type { Company, Contact, ContactInput } from "@/types/crm";

interface ContactFormModalProps {
  open: boolean;
  onClose: () => void;
  companies: Company[];
  initialContact?: Contact | null;
  onSubmit: (input: ContactInput) => { ok: boolean; error?: string };
}

export function ContactFormModal({
  open,
  onClose,
  companies,
  initialContact = null,
  onSubmit,
}: ContactFormModalProps) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [companyId, setCompanyId] = useState<string>("");
  const [jobTitle, setJobTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initialContact) {
      setFirstName(initialContact.firstName);
      setLastName(initialContact.lastName);
      setEmail(initialContact.email);
      setPhone(initialContact.phone);
      setCompanyId(initialContact.companyId ?? "");
      setJobTitle(initialContact.jobTitle);
      setNotes(initialContact.notes);
    } else {
      setFirstName("");
      setLastName("");
      setEmail("");
      setPhone("");
      setCompanyId("");
      setJobTitle("");
      setNotes("");
    }
    setError(null);
  }, [open, initialContact]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const result = onSubmit({
      firstName,
      lastName,
      email,
      phone,
      companyId: companyId || null,
      jobTitle,
      notes,
    });

    if (!result.ok) {
      setError(result.error ?? "Unable to save contact.");
      return;
    }

    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialContact ? "Edit contact" : "New contact"}
      description={
        initialContact
          ? "Update contact details. Email addresses must remain unique."
          : "Add a person to your CRM. Email addresses must be unique."
      }
      testId="contact-form-modal"
    >
      <form
        onSubmit={handleSubmit}
        data-testid="contact-form"
        className="space-y-4"
        noValidate
      >
        {error && (
          <div
            role="alert"
            data-testid="contact-form-error"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
          >
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="contact-first-name"
              className="block text-xs font-medium text-zinc-700"
            >
              First name <span className="text-rose-500">*</span>
            </label>
            <input
              id="contact-first-name"
              data-testid="contact-first-name-input"
              type="text"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="e.g. Hannah"
              className="mt-1 block w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="contact-last-name"
              className="block text-xs font-medium text-zinc-700"
            >
              Last name <span className="text-rose-500">*</span>
            </label>
            <input
              id="contact-last-name"
              data-testid="contact-last-name-input"
              type="text"
              required
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="e.g. Patel"
              className="mt-1 block w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="contact-email"
              className="block text-xs font-medium text-zinc-700"
            >
              Email <span className="text-rose-500">*</span>
            </label>
            <input
              id="contact-email"
              data-testid="contact-email-input"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.co.uk"
              className="mt-1 block w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="contact-phone"
              className="block text-xs font-medium text-zinc-700"
            >
              Phone
            </label>
            <input
              id="contact-phone"
              data-testid="contact-phone-input"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+44 20 7946 0000"
              className="mt-1 block w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="contact-company"
              className="block text-xs font-medium text-zinc-700"
            >
              Company
            </label>
            <select
              id="contact-company"
              data-testid="contact-company-select"
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
            >
              <option value="">No company</option>
              {companies.map((company) => (
                <option key={company.id} value={company.id}>
                  {company.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="contact-job-title"
              className="block text-xs font-medium text-zinc-700"
            >
              Job title
            </label>
            <input
              id="contact-job-title"
              data-testid="contact-job-title-input"
              type="text"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="e.g. VP of Operations"
              className="mt-1 block w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="contact-notes"
            className="block text-xs font-medium text-zinc-700"
          >
            Notes
          </label>
          <textarea
            id="contact-notes"
            data-testid="contact-notes-input"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Context, preferences, or follow-up details..."
            className="mt-1 block w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-zinc-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            data-testid="contact-form-cancel"
            className="rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            data-testid="contact-form-submit"
            className="rounded-lg bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-zinc-800"
          >
            {initialContact ? "Save changes" : "Create contact"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
