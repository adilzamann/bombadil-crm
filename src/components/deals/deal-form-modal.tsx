"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useCRM } from "@/context/crm-context";
import { Modal } from "@/components/ui/modal";
import { getContactFullName } from "@/lib/crm-logic";
import {
  DEAL_STAGES,
  type Company,
  type Contact,
  type Deal,
  type DealInput,
  type DealStage,
} from "@/types/crm";

interface DealFormModalProps {
  open: boolean;
  onClose: () => void;
  companies: Company[];
  contacts: Contact[];
  initialDeal?: Deal | null;
  onSubmit: (input: DealInput) => { ok: boolean; error?: string };
}

export function DealFormModal({
  open,
  onClose,
  companies,
  contacts,
  initialDeal = null,
  onSubmit,
}: DealFormModalProps) {
  const { bugFlags } = useCRM();
  const [name, setName] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [contactId, setContactId] = useState("");
  const [valueStr, setValueStr] = useState("");
  const [stage, setStage] = useState<DealStage>("Lead");
  const [expectedCloseDate, setExpectedCloseDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [savingAsync, setSavingAsync] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialDeal) {
      setName(initialDeal.name);
      setCompanyId(initialDeal.companyId);
      setContactId(initialDeal.contactId ?? "");
      setValueStr(String(initialDeal.value));
      setStage(initialDeal.stage);
      setExpectedCloseDate(initialDeal.expectedCloseDate);
    } else {
      setName("");
      setCompanyId(companies[0]?.id ?? "");
      setContactId("");
      setValueStr("");
      setStage("Lead");
      setExpectedCloseDate("");
    }
    setError(null);
    setSavingAsync(false);
  }, [open, initialDeal, companies]);

  const companyContacts = useMemo(() => {
    if (!companyId) return [];
    return contacts.filter((c) => c.companyId === companyId);
  }, [contacts, companyId]);

  const handleCompanyChange = (nextCompanyId: string) => {
    setCompanyId(nextCompanyId);
    // Enforce Rule 4 in UI: clear selected contact if they don't belong to the new company
    if (contactId) {
      const selected = contacts.find((c) => c.id === contactId);
      if (!selected || selected.companyId !== nextCompanyId) {
        setContactId("");
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (valueStr.trim() === "") {
      setError("Deal value is required.");
      return;
    }

    const numericValue = Number(valueStr);
    if (Number.isNaN(numericValue)) {
      setError("Deal value must be a valid number.");
      return;
    }

    const payload: DealInput = {
      name,
      companyId,
      contactId: contactId || null,
      value: numericValue,
      stage,
      expectedCloseDate,
    };

    // Deliberate Bug Lab fault (OFF by default): simulated async save without
    // disabling submit, allowing rapid double-clicks to create duplicate deals.
    if (bugFlags.doubleSubmitDeals && !initialDeal) {
      setSavingAsync(true);
      window.setTimeout(() => {
        const result = onSubmit(payload);
        setSavingAsync(false);
        if (!result.ok) {
          setError(result.error ?? "Unable to save deal.");
          return;
        }
        onClose();
      }, 350);
      return;
    }

    const result = onSubmit(payload);

    if (!result.ok) {
      setError(result.error ?? "Unable to save deal.");
      return;
    }

    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialDeal ? "Edit deal" : "New deal"}
      description={
        initialDeal
          ? "Update deal value, stage, or associated records."
          : "Create a deal linked to an existing company."
      }
      testId="deal-form-modal"
    >
      <form
        onSubmit={handleSubmit}
        data-testid="deal-form"
        className="space-y-4"
        noValidate
      >
        {error && (
          <div
            role="alert"
            data-testid="deal-form-error"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
          >
            {error}
          </div>
        )}

        {companies.length === 0 && (
          <div
            role="alert"
            className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
          >
            You need at least one company before creating a deal.
          </div>
        )}

        <div>
          <label
            htmlFor="deal-name"
            className="block text-xs font-medium text-zinc-700"
          >
            Deal name <span className="text-rose-500">*</span>
          </label>
          <input
            id="deal-name"
            data-testid="deal-name-input"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Annual Enterprise Plan"
            className="mt-1 block w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="deal-company"
              className="block text-xs font-medium text-zinc-700"
            >
              Company <span className="text-rose-500">*</span>
            </label>
            <select
              id="deal-company"
              data-testid="deal-company-select"
              required
              value={companyId}
              onChange={(e) => handleCompanyChange(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
            >
              <option value="" disabled>
                Select a company
              </option>
              {companies.map((company) => (
                <option key={company.id} value={company.id}>
                  {company.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="deal-contact"
              className="block text-xs font-medium text-zinc-700"
            >
              Contact
            </label>
            <select
              id="deal-contact"
              data-testid="deal-contact-select"
              value={contactId}
              onChange={(e) => setContactId(e.target.value)}
              disabled={!companyId}
              className="mt-1 block w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none disabled:bg-zinc-50 disabled:text-zinc-400"
            >
              <option value="">No contact assigned</option>
              {companyContacts.map((contact) => (
                <option key={contact.id} value={contact.id}>
                  {getContactFullName(contact)}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] text-zinc-400">
              Only contacts belonging to the selected company are shown.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="deal-value"
              className="block text-xs font-medium text-zinc-700"
            >
              Value (£) <span className="text-rose-500">*</span>
            </label>
            <input
              id="deal-value"
              data-testid="deal-value-input"
              type="number"
              min={0}
              step="any"
              required
              value={valueStr}
              onChange={(e) => setValueStr(e.target.value)}
              placeholder="25000"
              className="mt-1 block w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="deal-stage"
              className="block text-xs font-medium text-zinc-700"
            >
              Stage <span className="text-rose-500">*</span>
            </label>
            <select
              id="deal-stage"
              data-testid="deal-stage-select"
              value={stage}
              onChange={(e) => setStage(e.target.value as DealStage)}
              className="mt-1 block w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
            >
              {DEAL_STAGES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="deal-close-date"
              className="block text-xs font-medium text-zinc-700"
            >
              Expected close
            </label>
            <input
              id="deal-close-date"
              data-testid="deal-close-date-input"
              type="date"
              value={expectedCloseDate}
              onChange={(e) => setExpectedCloseDate(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-zinc-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            data-testid="deal-form-cancel"
            className="rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={companies.length === 0}
            data-testid="deal-form-submit"
            className="rounded-lg bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {initialDeal
              ? "Save changes"
              : savingAsync
                ? "Saving deal..."
                : "Create deal"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
