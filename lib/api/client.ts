/**
 * The one way the FE talks to the Veriqa API.
 *
 * Every response uses the BE envelope:
 *   success → { success: true,  data, meta? }
 *   failure → { success: false, error: { code, message, details?, path, timestamp } }
 * `api()` returns `data` or throws an ApiError carrying `code` / `message` / `details`.
 * The session lives in the httpOnly `veriqa_session` cookie, so every call sends credentials.
 */

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = "ApiError";
  }

  /** Per-field messages of a VALIDATION_FAILED error: { email: "Enter a valid email address." }. */
  get fields(): Record<string, string> {
    if (this.code !== "VALIDATION_FAILED") return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(this.details)) {
      const msg = Array.isArray(v) ? v[0] : v;
      if (typeof msg === "string") out[k] = msg;
    }
    return out;
  }
}

type Envelope<T> =
  | { success: true; data: T; meta?: Record<string, unknown> }
  | { success: false; error: { code: string; message: string; details?: Record<string, unknown> } };

type Query = Record<string, string | number | boolean | undefined | null>;

type Init = { method?: string; body?: unknown; query?: Query; signal?: AbortSignal };

/** `data` of the envelope; throws ApiError on failure. */
export async function api<T>(path: string, init: Init = {}): Promise<T> {
  return (await apiWithMeta<T>(path, init)).data;
}

/** `data` plus `meta` (pagination: { page, pageSize, total }). */
export async function apiWithMeta<T, M = Record<string, unknown>>(
  path: string,
  init: Init = {},
): Promise<{ data: T; meta: M }> {
  const url = new URL(API_URL + path);
  for (const [k, v] of Object.entries(init.query ?? {})) {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
  }

  const isForm = typeof FormData !== "undefined" && init.body instanceof FormData;
  const method = init.method ?? (init.body === undefined ? "GET" : "POST");
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      credentials: "include",
      // FormData (file uploads) sets its own multipart Content-Type with the boundary.
      headers: init.body === undefined || isForm ? undefined : { "Content-Type": "application/json" },
      body: init.body === undefined ? undefined : isForm ? (init.body as FormData) : JSON.stringify(init.body),
      signal: init.signal,
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new ApiError(0, "NETWORK_ERROR", "Can't reach the Veriqa server. Check your connection and try again.");
  }

  // something was changed: the sidebar counts may be out of date (lib/inbox.tsx)
  if (res.ok && method !== "GET" && typeof window !== "undefined") window.dispatchEvent(new CustomEvent("veriqa:changed", { detail: path }));

  if (res.status === 204) return { data: undefined as T, meta: {} as M };

  let body: Envelope<T> | null = null;
  try {
    body = (await res.json()) as Envelope<T>;
  } catch {
    /* non-JSON body (proxy error page…) */
  }

  if (body && body.success) return { data: body.data, meta: (body.meta ?? {}) as M };
  if (body && body.success === false) {
    const { code, message, details } = body.error;
    if (code === "WORKSPACE_SUSPENDED" && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("veriqa:workspace-suspended"));
    }
    if (code === "PLAN_LIMIT_REACHED" && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("veriqa:plan-limit", { detail: message }));
    }
    if ((res.status === 401 || code === "UNAUTHENTICATED") && !path.startsWith("/auth/") && path !== "/me" && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("veriqa:unauthorized", { detail: message }));
    }
    throw new ApiError(res.status, code, message, details);
  }
  throw new ApiError(res.status, "UNEXPECTED_RESPONSE", "The server sent an unexpected response. Please try again.");
}

export const isApiError = (e: unknown, code?: string): e is ApiError =>
  e instanceof ApiError && (code === undefined || e.code === code);

/** Message to show for any thrown value. */
export const errorMessage = (e: unknown) =>
  e instanceof Error ? e.message : "Something went wrong. Please try again.";
