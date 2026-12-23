import { type NextRequest, NextResponse } from "next/server";

/**
 * The admin site lives in this app under /admin and is served on its own domain (ADMIN_HOST, e.g.
 * admin-veriqa.xyz): there every path is the admin site. On the product's domain /admin does not exist.
 * Without ADMIN_HOST (local development) /admin is reachable on any host.
 */
export function proxy(req: NextRequest) {
  const adminHost = (process.env.ADMIN_HOST ?? "").trim().toLowerCase();
  const host = (req.headers.get("host") ?? "").split(":")[0].toLowerCase();
  const { pathname } = req.nextUrl;
  if (adminHost && host === adminHost) {
    if (pathname === "/admin" || pathname.startsWith("/admin/")) return NextResponse.next();
    const url = req.nextUrl.clone();
    url.pathname = pathname === "/" ? "/admin" : `/admin${pathname}`;
    return NextResponse.rewrite(url);
  }
  if (adminHost && (pathname === "/admin" || pathname.startsWith("/admin/"))) {
    return new NextResponse("Not found", { status: 404 });
  }
  return NextResponse.next();
}

export const config = {
  // pages only: not Next's files, the admin API proxy or static files
  matcher: ["/((?!_next/|admin-api/|.*\\.[a-zA-Z0-9]+$).*)"],
};
