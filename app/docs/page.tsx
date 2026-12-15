import * as React from "react";
import { DocsPortal } from "@/components/docs/docs-portal";

export default function DocsPage() {
  return (
    <React.Suspense fallback={<div className="p-8 text-sm text-muted-foreground">Loading documentation...</div>}>
      <DocsPortal />
    </React.Suspense>
  );
}
