/** The row model the test-case tables and lists render. */
import type { ApiTestCase } from "@/lib/api/test-management.api";
import type { CaseStatus, Priority, TestResult, TestType } from "@/lib/types";
import { PRIORITY_LABEL, RESULT_LABEL, STATUS_LABEL, TYPE_LABEL } from "./labels";

export type CaseRow = {
  id: string;
  code: string;
  title: string;
  module: string;
  suiteId: string | null;
  suiteName: string | null;
  priority: Priority;
  type: TestType;
  status: CaseStatus;
  lastResult: TestResult;
  automated: boolean;
  ownerId: string | null;
  owner: string;
  tags: string[];
  stepCount: number;
  updatedAt: string;
  api: ApiTestCase;
};

export function toRow(c: ApiTestCase): CaseRow {
  return {
    id: c.id,
    code: c.code,
    title: c.title,
    module: c.module ?? "",
    suiteId: c.suite?.id ?? null,
    suiteName: c.suite?.name ?? null,
    priority: PRIORITY_LABEL[c.priority],
    type: TYPE_LABEL[c.type],
    status: STATUS_LABEL[c.status],
    lastResult: RESULT_LABEL[c.lastResult],
    automated: c.automated,
    ownerId: c.owner?.id ?? null,
    owner: c.owner?.name ?? "Unassigned",
    tags: c.tags,
    stepCount: c.stepCount,
    updatedAt: c.updatedAt,
    api: c,
  };
}
