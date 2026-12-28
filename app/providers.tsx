"use client";
import { ThemeProvider, useTheme } from "next-themes";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { UIProvider } from "@/components/layout/ui-store";
import { SessionProvider, useSession } from "@/lib/session";
import { profileApi } from "@/lib/api/profile.api";
import { type Locale, PreferencesProvider } from "@/lib/i18n";
import { ConfirmHost } from "@/lib/confirm";
import * as React from "react";

/** Language / time zone from the account when signed in (saved there on change). */
function SessionPreferences({ children }: { children: React.ReactNode }) {
  const { user, refresh } = useSession();
  const onLocaleChange = React.useCallback(
    (l: Locale) => {
      if (user) profileApi.update({ locale: l }).then(() => refresh()).catch(() => undefined);
    },
    [user, refresh],
  );
  return (
    <PreferencesProvider account={user ? { locale: user.locale, timezone: user.timezone } : null} onLocaleChange={onLocaleChange}>
      {children}
    </PreferencesProvider>
  );
}

function ThemedToaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      theme={(resolvedTheme as "light" | "dark") ?? "light"}
      position="top-right"
      offset={80}
      toastOptions={{
        classNames: {
          toast: "!bg-surface !border-border-strong !text-foreground !shadow-pop !rounded-xl !text-sm !w-[26.25rem] !max-w-[calc(100vw-2rem)]",
          description: "!text-muted-foreground !text-xs",
        },
      }}
    />
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
      <TooltipProvider delayDuration={250}>
        <SessionProvider>
          <SessionPreferences>
            <UIProvider>
              {children}
              <ThemedToaster />
              <ConfirmHost />
            </UIProvider>
          </SessionPreferences>
        </SessionProvider>
      </TooltipProvider>
    </ThemeProvider>
  );
}
