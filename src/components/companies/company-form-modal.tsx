"use client";

import React, { useEffect, useState } from "react";
import { Modal } from "@/components/ui/modal";
import type { Company, CompanyInput } from "@/types/crm";

interface CompanyFormModalProps {
  open: boolean;
  onClose: () => void;
  initialCompany?: Company | null;
  onSubmit: (input: CompanyInput) => { ok: boolean; error?: string };
}

export function CompanyFormModal({
  open,
  onClose,
  initialCompany = null,
  onSubmit,
}: CompanyFormModalProps) {
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [industry, setIndustry] = useState("");
  const [employeeCount, setEmployeeCount] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initialCompany) {
      setName(initialCompany.name);
      setWebsite(initialCompany.website);
      setIndustry(initialCompany.industry);
      setEmployeeCount(
        initialCompany.employeeCount !== null
          ? String(initialCompany.employeeCount)
          : ""
      );
      setNotes(initialCompany.notes);
    } else {
      setName("");
      setWebsite("");
      setIndustry("");
      setEmployeeCount("");
      setNotes("");
    }
    setError(null);
  }, [open, initialCompany]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    let parsedEmployees: number | null = null;
    if (employeeCount.trim() !== "") {
      parsedEmployees = Number(employeeCount);
      if (Number.isNaN(parsedEmployees)) {
        setError("Employee count must be a valid number.");
        return;
      }
    }

    const result = onSubmit({
      name,
      website,
      industry,
      employeeCount: parsedEmployees,
      notes,
    });

    if (!result.ok) {
      setError(result.error ?? "Unable to save company.");
      return;
    }

    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialCompany ? "Edit company" : "New company"}
      description={
        initialCompany
          ? "Update organisation details."
          : "Add a company to link contacts and deals."
      }
      testId="company-form-modal"
    >
      <form
        onSubmit={handleSubmit}
        data-testid="company-form"
        className="space-y-4"
        noValidate
      >
        {error && (
          <div
            role="alert"
            data-testid="company-form-error"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
          >
            {error}
          </div>
        )}

        <div>
          <label
            htmlFor="company-name"
            className="block text-xs font-medium text-zinc-700"
          >
            Company name <span className="text-rose-500">*</span>
          </label>
          <input
            id="company-name"
            data-testid="company-name-input"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Northstar Analytics"
            className="mt-1 block w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="company-website"
              className="block text-xs font-medium text-zinc-700"
            >
              Website
            </label>
            <input
              id="company-website"
              data-testid="company-website-input"
              type="url"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://example.co.uk"
              className="mt-1 block w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="company-industry"
              className="block text-xs font-medium text-zinc-700"
            >
              Industry
            </label>
            <input
              id="company-industry"
              data-testid="company-industry-input"
              type="text"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              placeholder="e.g. FinTech"
              className="mt-1 block w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="company-employees"
            className="block text-xs font-medium text-zinc-700"
          >
            Employee count
          </label>
          <input
            id="company-employees"
            data-testid="company-employees-input"
            type="number"
            min={0}
            step={1}
            value={employeeCount}
            onChange={(e) => setEmployeeCount(e.target.value)}
            placeholder="e.g. 120"
            className="mt-1 block w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="company-notes"
            className="block text-xs font-medium text-zinc-700"
          >
            Notes
          </label>
          <textarea
            id="company-notes"
            data-testid="company-notes-input"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Account background, priorities, or territory notes..."
            className="mt-1 block w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-zinc-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            data-testid="company-form-cancel"
            className="rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            data-testid="company-form-submit"
            className="rounded-lg bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-zinc-800"
          >
            {initialCompany ? "Save changes" : "Create company"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
