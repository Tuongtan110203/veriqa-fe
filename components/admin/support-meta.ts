import type { PillColor } from "@/components/admin/ui";
import type { SupportReason, SupportStatus } from "@/lib/api/admin.api";

/** How a support conversation reads in the admin site (English source; t() translates). */
export const SUPPORT_STATUS: Record<SupportStatus, { label: string; color: PillColor }> = {
  waiting: { label: "Waiting for an answer", color: "amber" },
  active: { label: "Expert answering", color: "green" },
  resolved: { label: "Back to the AI", color: "gray" },
};
export const SUPPORT_REASON: Record<SupportReason, string> = {
  ai_unanswered: "AI could not answer",
  asked_for_human: "Asked for a person",
  ai_failed: "AI failed",
};
