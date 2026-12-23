"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { api, errorMessage } from "@/lib/api/client";
import { t } from "@/lib/i18n";
import { useSession } from "@/lib/session";

/** Opened from the admin site: trades the one-time code for a session as that user, then opens the product. */
function Impersonate() {
  const params = useSearchParams();
  const router = useRouter();
  const { refresh } = useSession();
  const [error, setError] = React.useState("");
  const started = React.useRef(false);

  React.useEffect(() => {
    if (started.current) return;
    started.current = true;
    const code = params.get("code");
    if (!code) {
      setError(t("This link is missing its code."));
      return;
    }
    api<void>("/auth/impersonation", { body: { code } })
      .then(() => refresh())
      .then(() => router.replace("/dashboard"))
      .catch((e: unknown) => setError(errorMessage(e)));
  }, [params, refresh, router]);

  return (
    <div className="grid min-h-dvh place-items-center p-6 text-center">
      {error ? (
        <div className="max-w-sm">
          <h1 className="text-lg font-semibold">{t("Could not open the account")}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{error}</p>
        </div>
      ) : (
        <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> {t("Opening the account…")}
        </p>
      )}
    </div>
  );
}

export default function ImpersonatePage() {
  return (
    <React.Suspense fallback={null}>
      <Impersonate />
    </React.Suspense>
  );
}
