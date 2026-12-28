"use client";

/** A test case's description as people read it: Markdown steps or Gherkin. */
function inline(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/`(.+?)`/g, '<code class="rounded-md bg-elevated px-1 font-mono text-[0.75rem]">$1</code>')
    .replace(/\*(.+?)\*/g, '<em class="text-muted-foreground">$1</em>');
}

export function Markdown({ text }: { text: string }) {
  return (
    <div className="space-y-1 text-sm leading-6">
      {text.split("\n").map((l, i) => {
        if (/^###\s/.test(l)) return <h4 key={i} className="pt-2 text-2xs font-semibold text-faint first:pt-0">{l.replace(/^###\s/, "")}</h4>;
        if (/^##\s/.test(l)) return <h3 key={i} className="pt-2 text-sm font-semibold">{l.replace(/^##\s/, "")}</h3>;
        const num = l.match(/^(\d+)\.\s(.*)/);
        if (num)
          return (
            <div key={i} className="flex gap-2">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-elevated font-mono text-2xs text-muted-foreground">{num[1]}</span>
              <span dangerouslySetInnerHTML={{ __html: inline(num[2]) }} />
            </div>
          );
        const sub = l.match(/^\s{2,}-\s(.*)/);
        if (sub) return <div key={i} className="ml-7 flex gap-1.5 text-[0.8125rem]"><span className="text-pass">→</span><span dangerouslySetInnerHTML={{ __html: inline(sub[1]) }} /></div>;
        const b = l.match(/^-\s(.*)/);
        if (b) return <div key={i} className="flex gap-2"><span className="text-faint">•</span><span dangerouslySetInnerHTML={{ __html: inline(b[1]) }} /></div>;
        if (!l.trim()) return <div key={i} className="h-1" />;
        return <p key={i} dangerouslySetInnerHTML={{ __html: inline(l) }} />;
      })}
    </div>
  );
}

export function Gherkin({ text }: { text: string }) {
  return (
    <pre className="overflow-x-auto rounded-md border border-border bg-code p-3 font-mono text-[0.78125rem] leading-[1.3125rem]">
      {text.split("\n").map((l, i) => {
        const m = l.match(/^(\s*)(Feature:|Scenario:|Scenario Outline:|Background:|Given|When|Then|And|But)(.*)$/);
        if (l.trim().startsWith("@")) return <div key={i} style={{ color: "var(--tok-type)" }}>{l}</div>;
        if (!m) return <div key={i}>{l || " "}</div>;
        const quoted = m[3].split(/(".*?")/g);
        return (
          <div key={i}>
            {m[1]}
            <span style={{ color: "var(--tok-kw)" }} className="font-semibold">{m[2]}</span>
            {quoted.map((q, j) => (q.startsWith('"') ? <span key={j} style={{ color: "var(--tok-str)" }}>{q}</span> : <span key={j}>{q}</span>))}
          </div>
        );
      })}
    </pre>
  );
}
