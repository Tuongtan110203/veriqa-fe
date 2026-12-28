"use client";
/** Monaco editor for spec and page object files. Load it with `next/dynamic` (browser only). */
import * as React from "react";
import Editor, { loader, type Monaco } from "@monaco-editor/react";
import { Loader2 } from "lucide-react";
import { useTheme } from "next-themes";
import { rootScale } from "@/lib/root-scale";

loader.config({ paths: { vs: "/monaco/vs" } });

type TsDefaults = { setDiagnosticsOptions: (o: { noSemanticValidation: boolean }) => void };

/** The editor has no types of the user's repository, so only syntax errors are meaningful. */
function configure(monaco: Monaco) {
  // the TypeScript API moved from `languages.typescript` to `typescript` in newer Monaco
  const m = monaco as unknown as { typescript?: { typescriptDefaults?: TsDefaults }; languages: { typescript?: { typescriptDefaults?: TsDefaults } } };
  // the editor sits in a card: same background as the card
  monaco.editor.defineTheme("veriqa-dark", { base: "vs-dark", inherit: true, rules: [], colors: { "editor.background": "#16181d", "editorGutter.background": "#16181d", "editor.lineHighlightBorder": "#262a31" } });
  monaco.editor.defineTheme("veriqa-light", { base: "vs", inherit: true, rules: [], colors: { "editor.background": "#ffffff", "editor.lineHighlightBorder": "#eceef2" } });
  (m.typescript?.typescriptDefaults ?? m.languages.typescript?.typescriptDefaults)?.setDiagnosticsOptions({ noSemanticValidation: true });
}

export default function CodeEditor({
  path,
  value,
  readOnly,
  label,
  onChange,
}: {
  /** one model (undo history, cursor) per file */
  path: string;
  value: string;
  readOnly: boolean;
  label: string;
  onChange: (value: string) => void;
}) {
  const { resolvedTheme } = useTheme();
  return (
    <Editor
      height="100%"
      path={path}
      language={/\.(m|c)?js$/.test(path) ? "javascript" : "typescript"}
      value={value}
      theme={resolvedTheme === "dark" ? "veriqa-dark" : "veriqa-light"}
      beforeMount={configure}
      onChange={(v) => onChange(v ?? "")}
      loading={<Loader2 className="size-5 animate-spin text-muted-foreground" />}
      options={{
        readOnly,
        domReadOnly: readOnly,
        ariaLabel: label,
        minimap: { enabled: false },
        fontSize: 13 * rootScale(),
        lineHeight: 20 * rootScale(),
        scrollBeyondLastLine: false,
        automaticLayout: true,
        tabSize: 2,
        wordWrap: "on",
        padding: { top: 12 },
      }}
    />
  );
}
