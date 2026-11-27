"use client";
import { ThemeProvider, useTheme } from "next-themes";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { UIProvider } from "@/components/layout/ui-store";
import { SessionProvider } from "@/lib/session";

function ThemedToaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      theme={(resolvedTheme as "light" | "dark") ?? "dark"}
      position="bottom-right"
      toastOptions={{
        classNames: {
          toast: "!bg-surface !border-border-strong !text-foreground !shadow-pop !rounded-lg !text-sm",
          description: "!text-muted-foreground !text-xs",
        },
      }}
    />
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
      <TooltipProvider delayDuration={250}>
        <SessionProvider>
          <UIProvider>
            {children}
            <ThemedToaster />
          </UIProvider>
        </SessionProvider>
      </TooltipProvider>
    </ThemeProvider>
  );
}
