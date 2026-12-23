import type { NextConfig } from "next";

/** Where this server reaches the API (inside Docker: http://api:4000); the browser never sees it. */
const apiInternal = (process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").replace(/\/$/, "");

const nextConfig: NextConfig = {
  devIndicators: false,
  // The admin site calls the API through its own domain, so its cookie is first-party there
  // (admin-veriqa.xyz is another site than api.veriqa.xyz: a cross-site cookie would not be sent).
  async rewrites() {
    return [{ source: "/admin-api/:path*", destination: `${apiInternal}/:path*` }];
  },
};

export default nextConfig;
