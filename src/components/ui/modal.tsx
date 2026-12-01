"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import { useCRM } from "@/context/crm-context";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  testId?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  testId = "modal-dialog",
  maxWidthClass = "max-w-lg",
  children,
}: ModalProps) {
  const { bugFlags, recordLeakedListeners } = useCRM();

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    // Deliberate Bug Lab fault (OFF by default): leak window listeners on modal close
    if (bugFlags.leakModalKeyListener) {
      const leakedCount = 1800;
      for (let i = 0; i < leakedCount; i++) {
        const noop = () => {
          void testId;
        };
        window.addEventListener("resize", noop);
      }
      recordLeakedListeners(leakedCount + 1);
      // Intentionally omit removeEventListener so Bombadil's noResourceLeak catches it!
      return;
    }

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose, bugFlags.leakModalKeyListener, recordLeakedListeners, testId]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-zinc-950/40 p-4 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${testId}-title`}
        data-testid={testId}
        className={`flex max-h-[90vh] w-full ${maxWidthClass} flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xl`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-zinc-100 px-5 py-4">
          <div>
            <h2
              id={`${testId}-title`}
              data-testid={`${testId}-title`}
              className="text-base font-semibold text-zinc-900"
            >
              {title}
            </h2>
            {description && (
              <p className="mt-0.5 text-xs text-zinc-500">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            data-testid={`${testId}-close`}
            className="rounded-md p-1 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}
