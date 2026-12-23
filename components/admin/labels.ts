import { t } from "@/lib/i18n";

/** AI job kinds as people call them (English source; t() translates). */
export const AI_KINDS: Record<string, string> = {
  requirement_analysis: "Requirement analysis",
  test_generation: "Test generation",
  failure_analysis: "Failure analysis",
  script_generation: "Script generation",
  locator_healing: "Self-healing",
  visual_classification: "Visual regression",
  pr_impact: "PR Impact",
  explorer: "AI Explorer",
  assistant: "Assistant",
};
export const aiKindLabel = (kind: string) => (AI_KINDS[kind] ? t(AI_KINDS[kind]) : kind);
