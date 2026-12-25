"use client";
import * as React from "react";

type UIState = {
  commandOpen: boolean;
  setCommandOpen: (v: boolean) => void;
  assistantOpen: boolean;
  openAssistant: (prompt?: string) => void;
  closeAssistant: () => void;
  assistantSeed: string | null;
  clearSeed: () => void;
  docsOpen: boolean;
  setDocsOpen: (v: boolean) => void;
  shortcutsOpen: boolean;
  setShortcutsOpen: React.Dispatch<React.SetStateAction<boolean>>;
};

const Ctx = React.createContext<UIState | null>(null);

export function UIProvider({ children }: { children: React.ReactNode }) {
  const [commandOpen, setCommandOpen] = React.useState(false);
  const [assistantOpen, setAssistantOpen] = React.useState(false);
  const [assistantSeed, setSeed] = React.useState<string | null>(null);
  const [docsOpen, setDocsOpen] = React.useState(false);
  const [shortcutsOpen, setShortcutsOpen] = React.useState(false);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((v) => !v);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        setAssistantOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const value: UIState = {
    shortcutsOpen,
    setShortcutsOpen,
    commandOpen,
    setCommandOpen,
    assistantOpen,
    openAssistant: (prompt) => {
      if (prompt) setSeed(prompt);
      setAssistantOpen(true);
    },
    closeAssistant: () => setAssistantOpen(false),
    assistantSeed,
    clearSeed: () => setSeed(null),
    docsOpen,
    setDocsOpen,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useUI() {
  const v = React.useContext(Ctx);
  if (!v) throw new Error("useUI must be used inside UIProvider");
  return v;
}
