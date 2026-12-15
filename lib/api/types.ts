/* Types shared by several API modules. Module-specific shapes live next to their endpoints (`<module>.api.ts`). */

export type Role = "owner" | "admin" | "member" | "viewer";
export type AssignableRole = Exclude<Role, "owner">;
export type ProjectRoleOverride = AssignableRole | "none";
export type ProjectRole = Role | "none";
export type Plan = "free" | "team" | "business" | "enterprise";

export interface UserIdentity {
  id: string;
  email: string;
  name: string;
}

/** A user as embedded in another resource (owner, author …). */
export interface UserRef {
  id: string;
  name: string;
  color: string | null;
}

/** `meta` of paginated list responses. */
export interface PageMeta {
  page: number;
  pageSize: number;
  total: number;
}
