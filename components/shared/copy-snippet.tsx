"use client";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

/** A command or a piece of configuration to copy, with what it is for above it. */
export function CopySnippet({ label, code }: { label: string; code: string }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
        <span>{label}</span>
        <Button
          type="button"
          size="xs"
          variant="ghost"
          onClick={() => {
            navigator.clipboard?.writeText(code);
            toast.success(t("Copied to clipboard"));
          }}
        >
          <Copy className="size-3" /> {t("Copy")}
        </Button>
      </div>
      <pre className="overflow-x-auto rounded-lg border border-border bg-code p-3 font-mono text-xs leading-5">{code}</pre>
    </div>
  );
}
