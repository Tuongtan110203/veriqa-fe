"use client";

import * as React from "react";
import { Keyboard } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/input";
import { useUI } from "./ui-store";
import { t } from "@/lib/i18n";

const SHORTCUTS = [
  { keys: ["Ctrl / ⌘", "K"], desc: "Open command palette" },
  { keys: ["["], desc: "Collapse or expand sidebar" },
  { keys: ["?"], desc: "Show keyboard shortcuts" },
  { keys: ["1", "2", "3", "4", "5"], desc: "Mark test Passed, Failed, Blocked, Retest, Skipped" },
  { keys: ["0"], desc: "Reset test result to Untested" },
  { keys: ["J", "K"], desc: "Next / previous test in execution" },
  { keys: ["Ctrl / ⌘", "J"], desc: "Ask the AI assistant" },
];

export function ShortcutsDialog() {
  const { shortcutsOpen: open, setShortcutsOpen: setOpen } = useUI();

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, select, [contenteditable=true]")) return;
      if (e.key === "?" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Keyboard className="size-4 text-primary" />
            {t("Keyboard shortcuts")}
          </DialogTitle>
        </DialogHeader>
        <div className="divide-y divide-border px-6 pb-5 pt-2">
          {SHORTCUTS.map((item) => (
            <div key={item.desc} className="flex items-center justify-between gap-4 py-2.5 text-sm">
              <span className="text-muted-foreground">{t(item.desc)}</span>
              <div className="flex shrink-0 items-center gap-1">
                {item.keys.map((k) => (
                  <Kbd key={k}>{k}</Kbd>
                ))}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
