"use client";
import * as React from "react";
import { toast } from "sonner";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CalendarClock, ChevronDown, Download, FileSpreadsheet, FileText, Mail, Table2, BarChart3, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tooltip as Tip } from "@/components/ui/tooltip";
import { PageHeader, Panel, SortHeader, useSort, Th } from "@/components/shared/primitives";
import { ChartFrame, ChartTooltip, Legend, axisProps, gridProps } from "@/components/shared/chart";
import { coverageByModule, durationTrend, failureTrend, passRateTrend, projects, typeDistribution } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

const projSeries = projects.slice(0, 4).map((p, i) => ({ key: p.key, label: p.name, color: `var(--chart-${i + 1})` }));
const failSeries = ["Product Bug", "Flaky / Timing", "Environment", "Test Script Issue", "Test Data"].map((k, i) => ({ key: k, label: k, color: `var(--chart-${i + 1})` }));

const comparison = projects.map((p, i) => ({
  name: p.name,
  key: p.key,
  passRate: p.passRate,
  coverage: [86, 91, 72, 54, 88, 41][i],
  flaky: [1.8, 2.4, 0.6, 6.1, 0.9, 3.2][i],
  mttr: [4.1, 5.2, 2.8, 9.4, 3.6, 7.7][i],
  automation: Math.round((p.automated / p.testCases) * 100),
  color: p.color,
}));

function Delta({ v, good = "up", unit = "" }: { v: number; good?: "up" | "down"; unit?: string }) {
  const up = v >= 0;
  const ok = good === "up" ? up : !up;
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-xs font-medium", ok ? "text-pass" : "text-fail")}>
      {up ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
      {Math.abs(v)}
      {unit}
    </span>
  );
}

export function AnalyticsView() {
  const [range, setRange] = React.useState("30");
  const [project, setProject] = React.useState("all");
  const [hidden, setHidden] = React.useState<Set<string>>(new Set());
  const [tableView, setTableView] = React.useState(false);
  const n = Number(range === "90" ? 30 : range);
  const pr = passRateTrend.slice(-n);
  const dur = durationTrend.slice(-n);
  const { sorted, sort, toggle } = useSort(comparison, { key: "passRate", dir: "desc" });

  const visibleProj = projSeries.filter((s) => project === "all" || projects.find((p) => p.id === project)?.key === s.key);

  const exportAs = (fmt: string) => {
    const id = toast.loading(`Generating ${fmt} report…`);
    setTimeout(() => toast.success(`Quality report ready`, { id, description: `aurora-quality-${range}d.${fmt.toLowerCase()} (simulated)` }), 1200);
  };

  return (
    <PageContainer wide>
      <PageHeader
        title="Reports & Analytics"
        description="Quality trends across projects, environments and test types."
        actions={
          <>
            <Tabs value={range} onValueChange={setRange}>
              <TabsList variant="segmented">
                <TabsTrigger value="7">7D</TabsTrigger>
                <TabsTrigger value="14">14D</TabsTrigger>
                <TabsTrigger value="30">30D</TabsTrigger>
                <TabsTrigger value="90">90D</TabsTrigger>
              </TabsList>
            </Tabs>
            <Select value={project} onValueChange={setProject}>
              <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All projects</SelectItem>
                {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button><Download /> Export report <ChevronDown /></Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem onSelect={() => exportAs("PDF")}><FileText /> PDF executive summary</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => exportAs("XLSX")}><FileSpreadsheet /> Excel (raw data)</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => toast.success("Weekly report scheduled", { description: "Every Monday 08:00 (GMT+7) to qa-leads@auroralabs.io" })}><CalendarClock /> Schedule weekly email</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => { navigator.clipboard?.writeText("https://app.veriqa.ai/reports/q4"); toast.success("Share link copied"); }}><Mail /> Share link</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        }
      />

      {/* Quality overview */}
      <div className="mb-4 grid gap-4 lg:grid-cols-[1.1fr_2fr]">
        <section className="relative overflow-hidden rounded-lg border border-border bg-surface p-5">
          <div className="bg-grid pointer-events-none absolute inset-0 opacity-50" />
          <div className="relative">
            <div className="text-xs text-muted-foreground">Overall test quality score</div>
            <div className="mt-2 flex items-end gap-3">
              <span className="tabular text-5xl font-semibold tracking-tighter">87</span>
              <span className="mb-1.5 text-lg text-faint">/ 100</span>
              <span className="mb-2 ml-auto"><Delta v={4} unit=" pts" /></span>
            </div>
            <div className="mt-4 flex h-2 gap-[2px] overflow-hidden rounded-full">
              {Array.from({ length: 20 }).map((_, i) => (
                <span key={i} className={cn("flex-1", i < 17 ? "bg-foreground" : i === 17 ? "bg-foreground/40" : "bg-elevated")} />
              ))}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">Weighted from pass rate (35%), requirement coverage (25%), flakiness (20%) and mean time to resolve failures (20%).</p>
          </div>
        </section>
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-4">
          {[
            { l: "Pass rate", v: "92.4%", d: <Delta v={1.3} unit=" pts" /> },
            { l: "Requirement coverage", v: "84.6%", d: <Delta v={3.2} unit=" pts" /> },
            { l: "Flaky rate", v: "2.1%", d: <Delta v={-0.4} good="down" unit=" pts" /> },
            { l: "Mean time to resolve", v: "4.3h", d: <Delta v={-1.8} good="down" unit="h" /> },
            { l: "Tests executed", v: "52,184", d: <Delta v={12} unit="%" /> },
            { l: "Automation ratio", v: "78%", d: <Delta v={5} unit=" pts" /> },
            { l: "Escaped defects", v: "3", d: <Delta v={-2} good="down" /> },
            { l: "Avg. run duration", v: "6m 28s", d: <Delta v={-9} good="down" unit="%" /> },
          ].map((k) => (
            <div key={k.l} className="bg-surface px-4 py-3">
              <div className="text-xs text-muted-foreground">{k.l}</div>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span className="tabular text-xl font-semibold tracking-tight">{k.v}</span>
                {k.d}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mb-4 grid gap-4 xl:grid-cols-3">
        <Panel
          className="xl:col-span-2"
          title="Test pass rate trends"
          description="Daily pass rate by project"
          actions={
            <Tip content={tableView ? "Show chart" : "Show data table"}>
              <Button size="icon-xs" variant="ghost" onClick={() => setTableView((t) => !t)}>{tableView ? <BarChart3 /> : <Table2 />}</Button>
            </Tip>
          }
          bodyClassName="px-2 pb-3 pt-3"
        >
          <Legend
            className="mb-2 px-3"
            items={visibleProj}
            hidden={hidden}
            onToggle={(k) => setHidden((h) => { const x = new Set(h); if (x.has(k)) x.delete(k); else x.add(k); return x; })}
          />
          {tableView ? (
            <div className="max-h-[260px] overflow-auto px-2">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-surface"><tr><Th>Date</Th>{visibleProj.map((s) => <Th key={s.key} className="text-right">{s.key}</Th>)}</tr></thead>
                <tbody>
                  {pr.map((r) => (
                    <tr key={String(r.date)} className="border-t border-border">
                      <td className="px-3 py-1.5 text-muted-foreground">{r.date}</td>
                      {visibleProj.map((s) => <td key={s.key} className="tabular px-3 py-1.5 text-right">{r[s.key]}%</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <ChartFrame height={260}>
              <ResponsiveContainer>
                <LineChart data={pr} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid {...gridProps} />
                  <XAxis dataKey="date" {...axisProps} interval={n > 14 ? 4 : 1} tickMargin={8} />
                  <YAxis {...axisProps} domain={[70, 100]} tickFormatter={(v) => `${v}%`} width={48} />
                  <ReferenceLine y={90} stroke="var(--chart-axis)" strokeDasharray="4 4" label={{ value: "Target 90%", position: "insideTopRight", fill: "var(--chart-axis)", fontSize: 10 }} />
                  <Tooltip cursor={{ stroke: "var(--border-strong)" }} content={<ChartTooltip valueFormatter={(v) => `${v}%`} />} />
                  {visibleProj.filter((s) => !hidden.has(s.key)).map((s) => (
                    <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.color} strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--surface)" }} isAnimationActive={false} />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </ChartFrame>
          )}
        </Panel>

        <Panel title="Test coverage" description="Requirement coverage by module · target 80%" bodyClassName="p-4">
          <div className="space-y-2.5">
            {[...coverageByModule].sort((a, b) => b.coverage - a.coverage).map((m) => (
              <Tip key={m.module} content={`${m.module}: ${m.coverage}% of ${m.requirements} requirements`} side="left">
                <div className="group grid cursor-default grid-cols-[96px_1fr_40px] items-center gap-3">
                  <span className="truncate text-xs text-muted-foreground group-hover:text-foreground">{m.module}</span>
                  <div className="relative h-4">
                    <div className="absolute inset-y-0 left-0 rounded-r-[3px] transition-all group-hover:brightness-110" style={{ width: `${m.coverage}%`, background: m.coverage >= 80 ? "var(--chart-1)" : "color-mix(in srgb, var(--chart-1) 45%, transparent)" }} />
                    <div className="absolute inset-y-[-3px] w-px bg-foreground/40" style={{ left: "80%" }} />
                  </div>
                  <span className={cn("tabular text-right text-xs", m.coverage < 80 && "text-flaky")}>{m.coverage}%</span>
                </div>
              </Tip>
            ))}
          </div>
          <p className="mt-4 text-2xs text-faint">Lighter bars are below target. Vertical rule marks 80%.</p>
        </Panel>
      </div>

      <div className="mb-4 grid gap-4 xl:grid-cols-2">
        <Panel title="Failure trends" description="Unique failures per day by AI classification" bodyClassName="px-2 pb-3 pt-3">
          <Legend className="mb-2 px-3" items={failSeries} />
          <ChartFrame height={240}>
            <ResponsiveContainer>
              <BarChart data={failureTrend} margin={{ top: 8, right: 12, left: -16, bottom: 0 }} barCategoryGap="24%">
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="date" {...axisProps} tickMargin={8} interval={1} />
                <YAxis {...axisProps} width={40} />
                <Tooltip cursor={{ fill: "var(--hover)" }} content={<ChartTooltip showTotal />} />
                {failSeries.map((s, i) => (
                  <Bar key={s.key} dataKey={s.key} stackId="f" fill={s.color} stroke="var(--surface)" strokeWidth={1} radius={i === failSeries.length - 1 ? [3, 3, 0, 0] : 0} maxBarSize={26} isAnimationActive={false} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </ChartFrame>
        </Panel>

        <Panel title="Execution duration trends" description="Per-run duration percentiles (minutes)" bodyClassName="px-2 pb-3 pt-3">
          <Legend className="mb-2 px-3" items={[{ key: "p50", label: "Median (p50)", color: "var(--chart-1)" }, { key: "p95", label: "Slowest 5% (p95)", color: "var(--chart-2)" }]} />
          <ChartFrame height={240}>
            <ResponsiveContainer>
              <AreaChart data={dur} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="g95" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-2)" stopOpacity={0.18} />
                    <stop offset="100%" stopColor="var(--chart-2)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="g50" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.18} />
                    <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="date" {...axisProps} interval={n > 14 ? 4 : 1} tickMargin={8} />
                <YAxis {...axisProps} width={48} tickFormatter={(v) => `${v}m`} />
                <Tooltip cursor={{ stroke: "var(--border-strong)" }} content={<ChartTooltip valueFormatter={(v) => `${v} min`} />} />
                <Area type="monotone" dataKey="p95" name="p95" stroke="var(--chart-2)" strokeWidth={2} fill="url(#g95)" isAnimationActive={false} />
                <Area type="monotone" dataKey="p50" name="p50" stroke="var(--chart-1)" strokeWidth={2} fill="url(#g50)" isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </ChartFrame>
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <Panel title="Project comparison" description="Click a column to sort">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="border-b border-border">
                <tr>
                  <SortHeader label="Project" k="name" sort={sort} onSort={toggle} />
                  <SortHeader label="Pass rate" k="passRate" sort={sort} onSort={toggle} />
                  <SortHeader label="Coverage" k="coverage" sort={sort} onSort={toggle} />
                  <SortHeader label="Automation" k="automation" sort={sort} onSort={toggle} />
                  <SortHeader label="Flaky %" k="flaky" sort={sort} onSort={toggle} />
                  <SortHeader label="MTTR" k="mttr" sort={sort} onSort={toggle} />
                </tr>
              </thead>
              <tbody>
                {sorted.map((r) => (
                  <tr key={r.key} className="border-b border-border transition last:border-0 hover:bg-hover/40">
                    <td className="px-3 py-2.5">
                      <span className="inline-flex items-center gap-2 font-medium">
                        <span className="flex size-5 items-center justify-center rounded-[4px] font-mono text-[8px] font-bold text-white" style={{ background: r.color }}>{r.key}</span>
                        {r.name}
                      </span>
                    </td>
                    {(["passRate", "coverage", "automation"] as const).map((k) => (
                      <td key={k} className="px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-elevated">
                            <div className="h-full rounded-full bg-foreground/70" style={{ width: `${r[k]}%` }} />
                          </div>
                          <span className={cn("tabular text-xs", k === "passRate" && r[k] < 85 && "text-fail", k === "coverage" && r[k] < 80 && "text-flaky")}>{r[k]}%</span>
                        </div>
                      </td>
                    ))}
                    <td className={cn("tabular px-3 py-2.5 text-xs", r.flaky > 3 && "text-flaky")}>{r.flaky}%</td>
                    <td className={cn("tabular px-3 py-2.5 text-xs", r.mttr > 6 && "text-fail")}>{r.mttr}h</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel title="Test type distribution" description={`${typeDistribution.reduce((a, d) => a + d.value, 0).toLocaleString()} test cases`} bodyClassName="p-4">
          <div className="space-y-3">
            {typeDistribution.map((d) => {
              const max = typeDistribution[0].value;
              const total = typeDistribution.reduce((a, x) => a + x.value, 0);
              return (
                <Tip key={d.type} content={`${d.type}: ${d.value.toLocaleString()} (${((d.value / total) * 100).toFixed(1)}%)`} side="left">
                  <div className="group cursor-default">
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-muted-foreground group-hover:text-foreground">{d.type}</span>
                      <span className="tabular">{d.value.toLocaleString()} <span className="text-faint">{((d.value / total) * 100).toFixed(0)}%</span></span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-elevated">
                      <div className="h-full rounded-full bg-[var(--chart-1)] transition-all group-hover:brightness-110" style={{ width: `${(d.value / max) * 100}%` }} />
                    </div>
                  </div>
                </Tip>
              );
            })}
          </div>
        </Panel>
      </div>
    </PageContainer>
  );
}
