"use client";

import React from "react";

export function PageLoadingSkeleton() {
  return (
    <div
      data-testid="page-loading-skeleton"
      aria-busy="true"
      aria-label="Loading workspace data"
      className="animate-pulse space-y-6"
    >
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-6 w-40 rounded bg-zinc-200" />
          <div className="h-4 w-64 rounded bg-zinc-100" />
        </div>
        <div className="h-9 w-32 rounded-lg bg-zinc-200" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-28 rounded-xl border border-zinc-200 bg-white p-5"
          >
            <div className="h-3 w-24 rounded bg-zinc-100" />
            <div className="mt-4 h-7 w-20 rounded bg-zinc-200" />
          </div>
        ))}
      </div>
      <div className="h-64 rounded-xl border border-zinc-200 bg-white" />
    </div>
  );
}
