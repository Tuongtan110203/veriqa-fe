/* BE module: pr-impact — the services of a project's application and their dependency graph, under `/projects/:projectId/services`. */
import { api } from "./client";

export const DEPENDENCY_KINDS = ["calls", "library", "contract", "event"] as const;
export type DependencyKind = (typeof DEPENDENCY_KINDS)[number];

export interface ProjectService {
  id: string;
  /** short name; tests are linked by the tag service:<name> */
  name: string;
  description: string;
  repoOwner: string;
  repoName: string;
  defaultBranch: string;
  /** monorepo folder ending in "/", "" = the whole repository */
  pathPrefix: string;
  /** globs (inside the folder) of what other repositories rely on: DTOs, API routes, shared rules */
  contractPaths: string[];
  /** last 4 characters of this service's own token; null = the CI connection's or the workspace's GitHub */
  tokenLast4: string | null;
  createdAt: string;
  updatedAt: string;
}

/** `fromServiceId` depends on `toServiceId`: a change to "to" can break "from". */
export interface ServiceDependency {
  id: string;
  fromServiceId: string;
  toServiceId: string;
  kind: DependencyKind;
  note: string;
  createdAt: string;
}

export interface ServiceGraph {
  services: ProjectService[];
  dependencies: ServiceDependency[];
  /** the tests repository (CI connection), read for pull requests while no service is listed */
  testsRepo: string | null;
  /** starting points for contract paths, by kind of project */
  contractPresets: Record<string, string[]>;
}

export interface DependencySuggestion {
  fromServiceId: string;
  toServiceId: string;
  kind: "library";
  reason: string;
}

export interface CreateServiceBody {
  name: string;
  description?: string;
  repoOwner: string;
  repoName: string;
  defaultBranch?: string;
  pathPrefix?: string;
  contractPaths?: string[];
  token?: string;
}

const base = (projectId: string) => `/projects/${projectId}/services`;

export const servicesApi = {
  graph: (projectId: string) => api<ServiceGraph>(base(projectId)),
  create: (projectId: string, body: CreateServiceBody) => api<ProjectService>(base(projectId), { method: "POST", body }),
  update: (projectId: string, id: string, body: Partial<Omit<CreateServiceBody, "repoOwner" | "repoName">>) =>
    api<ProjectService>(`${base(projectId)}/${id}`, { method: "PATCH", body }),
  remove: (projectId: string, id: string) => api<void>(`${base(projectId)}/${id}`, { method: "DELETE" }),
  addDependency: (projectId: string, body: { fromServiceId: string; toServiceId: string; kind?: DependencyKind; note?: string }) =>
    api<ServiceDependency>(`${base(projectId)}/dependencies`, { method: "POST", body }),
  removeDependency: (projectId: string, id: string) => api<void>(`${base(projectId)}/dependencies/${id}`, { method: "DELETE" }),
  /** read from the services' package.json files; only what is not declared yet */
  suggestions: (projectId: string) => api<{ items: DependencySuggestion[]; unreadable: string[] }>(`${base(projectId)}/suggestions`),
};
