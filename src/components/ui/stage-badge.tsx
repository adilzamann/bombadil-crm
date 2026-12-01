"use client";

import React from "react";
import { Phone, Mail, Calendar, FileText } from "lucide-react";
import type { ActivityType, DealStage } from "@/types/crm";

const STAGE_STYLES: Record<DealStage, string> = {
  Lead: "bg-zinc-100 text-zinc-700 border-zinc-200",
  Qualified: "bg-sky-50 text-sky-700 border-sky-200",
  Proposal: "bg-violet-50 text-violet-700 border-violet-200",
  Negotiation: "bg-amber-50 text-amber-800 border-amber-200",
  Won: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Lost: "bg-rose-50 text-rose-700 border-rose-200",
};

export function StageBadge({ stage }: { stage: DealStage }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${STAGE_STYLES[stage]}`}
    >
      {stage}
    </span>
  );
}

const ACTIVITY_STYLES: Record<
  ActivityType,
  { badge: string; icon: React.ComponentType<{ className?: string }> }
> = {
  Call: { badge: "bg-sky-50 text-sky-700 border-sky-200", icon: Phone },
  Email: { badge: "bg-violet-50 text-violet-700 border-violet-200", icon: Mail },
  Meeting: {
    badge: "bg-amber-50 text-amber-800 border-amber-200",
    icon: Calendar,
  },
  Note: { badge: "bg-zinc-100 text-zinc-700 border-zinc-200", icon: FileText },
};

export function ActivityTypeBadge({ type }: { type: ActivityType }) {
  const config = ACTIVITY_STYLES[type];
  const Icon = config.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${config.badge}`}
    >
      <Icon className="h-3 w-3" />
      {type}
    </span>
  );
}
