"use client";
import * as React from "react";
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Globe,
  History,
  Loader2,
  Mail,
  Pause,
  Play,
  RefreshCw,
  Server,
  Terminal,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PublicPage } from "@/components/legal/public-page";
import { errorMessage } from "@/lib/api/client";
import { type ApiHealth, healthApi, type HealthStatus } from "@/lib/api/health.api";
import { usePreferences, t } from "@/lib/i18n";
import { LEGAL } from "@/lib/legal";
import { cn } from "@/lib/utils";

const POLL_MS = 30_000;
const DB_SLOW_MS = 500;
const DB_TIMEOUT_MS = 3000;
const MAX_SESSION_PROBES = 16;

type ProbeSample = {
  id: number;
  at: string;
  status: HealthStatus;
  latencyMs: number | null;
  roundTripMs: number;
};

const TONE: Record<
  HealthStatus,
  { labelEn: string; labelVi: string; text: string; dot: string; banner: string; bar: string; Icon: typeof CheckCircle2 }
> = {
  operational: {
    labelEn: "Operational",
    labelVi: "Hoạt động bình thường",
    text: "text-pass",
    dot: "bg-pass",
    banner: "border-pass/30 from-pass/12",
    bar: "bg-pass",
    Icon: CheckCircle2,
  },
  degraded: {
    labelEn: "Degraded",
    labelVi: "Hiệu năng suy giảm",
    text: "text-flaky",
    dot: "bg-flaky",
    banner: "border-flaky/30 from-flaky/12",
    bar: "bg-flaky",
    Icon: AlertTriangle,
  },
  down: {
    labelEn: "Outage",
    labelVi: "Gián đoạn",
    text: "text-fail",
    dot: "bg-fail",
    banner: "border-fail/30 from-fail/12",
    bar: "bg-fail",
    Icon: XCircle,
  },
};

function uptime(s: number) {
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${Math.max(1, m)}m`;
}

export function StatusPageContent() {
  const { locale } = usePreferences();
  const isVi = locale === "vi";

  return (
    <PublicPage
      eyebrow={isVi ? "Giám sát vận hành" : "Observability"}
      title={isVi ? "Trạng thái hệ thống" : "System status"}
      description={
        isVi
          ? "Kiểm tra trực tiếp sức khỏe ứng dụng web, NestJS API, độ trễ PostgreSQL và trạng thái gửi email SMTP."
          : "Live telemetry of the Veriqa web app, NestJS API, PostgreSQL round-trip latency, and SMTP email delivery."
      }
      meta={
        <>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 font-mono text-2xs">
            <Terminal className="size-3.5 text-primary" aria-hidden="true" />
            GET /health
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-xs">
            <Activity className="size-3.5 text-pass" aria-hidden="true" />
            {isVi ? "Tự làm mới mỗi 30 giây" : "Polls every 30s"}
          </span>
        </>
      }
    >
      <div className="max-w-5xl">
        <StatusView />
      </div>
    </PublicPage>
  );
}

/** Live status from GET /health, refreshed every 30 s and whenever the tab becomes visible. */
export function StatusView() {
  const { locale } = usePreferences();
  const isVi = locale === "vi";

  const [health, setHealth] = React.useState<ApiHealth | null>(null);
  const [error, setError] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [autoRefresh, setAutoRefresh] = React.useState(true);
  const [checkedAt, setCheckedAt] = React.useState<Date | null>(null);
  const [probes, setProbes] = React.useState<ProbeSample[]>([]);
  const [copiedJson, setCopiedJson] = React.useState(false);
  const probeIdRef = React.useRef(1);

  const check = React.useCallback(async () => {
    setLoading(true);
    const t0 = performance.now();
    try {
      const data = await healthApi.get();
      const roundTripMs = Math.round(performance.now() - t0);
      setHealth(data);
      setError("");
      setProbes((prev) => [
        ...prev.slice(-(MAX_SESSION_PROBES - 1)),
        {
          id: probeIdRef.current++,
          at: new Date().toLocaleTimeString(),
          status: data.status,
          latencyMs: data.checks.database.latencyMs,
          roundTripMs,
        },
      ]);
    } catch (e) {
      const roundTripMs = Math.round(performance.now() - t0);
      setHealth(null);
      setError(errorMessage(e));
      setProbes((prev) => [
        ...prev.slice(-(MAX_SESSION_PROBES - 1)),
        {
          id: probeIdRef.current++,
          at: new Date().toLocaleTimeString(),
          status: "down",
          latencyMs: null,
          roundTripMs,
        },
      ]);
    } finally {
      setCheckedAt(new Date());
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void check();
  }, [check]);

  React.useEffect(() => {
    if (!autoRefresh) return;
    const t = window.setInterval(() => document.visibilityState === "visible" && void check(), POLL_MS);
    const onVisible = () => document.visibilityState === "visible" && void check();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(t);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [autoRefresh, check]);

  const overall: HealthStatus | null = health ? health.status : error ? "down" : null;

  const headline = React.useMemo(() => {
    if (!overall) {
      return {
        title: isVi ? "Đang kiểm tra hệ thống…" : "Checking Veriqa…",
        sub: isVi ? "Đang gửi probe tới API và cơ sở dữ liệu." : "Probing the API, PostgreSQL, and mail transport.",
      };
    }
    if (overall === "operational") {
      return {
        title: isVi ? "Tất cả dịch vụ hoạt động ổn định" : "All systems operational",
        sub: isVi ? "Web, API, PostgreSQL và Email đang vận hành bình thường." : "Web app, API, PostgreSQL, and email delivery are healthy.",
      };
    }
    if (overall === "degraded") {
      return {
        title: isVi ? "Một số thành phần đang suy giảm hiệu năng" : "Some systems are degraded",
        sub: isVi
          ? "Hệ thống vẫn truy cập được nhưng có thành phần phản hồi chậm hoặc đang chạy chế độ log."
          : "Veriqa is reachable, though one dependency is slow or running in fallback mode.",
      };
    }
    return {
      title: isVi ? "Hệ thống đang gặp gián đoạn" : "Service outage detected",
      sub: error || (isVi ? "Không kết nối được tới Veriqa API." : "Unable to reach the Veriqa API."),
    };
  }, [overall, error, isVi]);

  const dbLatency = health?.checks.database.latencyMs ?? null;
  const dbMeterRatio = dbLatency != null ? Math.min(1, Math.max(0.06, dbLatency / DB_SLOW_MS)) : 0;

  const cards: {
    name: string;
    desc: string;
    Icon: typeof Globe;
    status: HealthStatus | null;
    metric?: string;
    extra?: React.ReactNode;
  }[] = [
    {
      name: isVi ? "Ứng dụng Web (Next.js)" : "Web app (Next.js)",
      desc: isVi ? "Giao diện người dùng, xác thực và điều hướng" : "UI, authentication screens, and client routing",
      Icon: Globe,
      status: "operational",
      metric: isVi ? "Đang phục vụ phiên hiện tại" : "Serving this page",
    },
    {
      name: isVi ? "Veriqa API (NestJS)" : "Veriqa API (NestJS)",
      desc: isVi ? "Xử lý yêu cầu từ giao diện, CI và MCP" : "Handles workspace requests, CI webhooks, and MCP",
      Icon: Server,
      status: health ? health.checks.api.status : error ? "down" : null,
      metric: health
        ? `${isVi ? "Uptime" : "Up"} ${uptime(health.uptimeS)} · v${health.version}`
        : error
          ? isVi
            ? "Không phản hồi"
            : "Not reachable"
          : undefined,
    },
    {
      name: isVi ? "Cơ sở dữ liệu PostgreSQL" : "PostgreSQL Database",
      desc: isVi ? "Lưu dự án, test case, yêu cầu và lịch sử chạy" : "Stores projects, test cases, requirements, and runs",
      Icon: Database,
      status: health ? health.checks.database.status : null,
      metric: health
        ? dbLatency != null
          ? `${dbLatency} ms round-trip (${isVi ? `ngưỡng chậm > ${DB_SLOW_MS} ms` : `slow threshold > ${DB_SLOW_MS} ms`})`
          : isVi
            ? "Không phản hồi"
            : "Not responding"
        : error
          ? isVi
            ? "Không xác định"
            : "Unknown"
          : undefined,
      extra:
        dbLatency != null ? (
          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-elevated" aria-hidden="true">
            <div
              className={cn(
                "h-full origin-left rounded-full transition-transform duration-300",
                dbLatency > DB_SLOW_MS ? "bg-flaky" : "bg-pass",
              )}
              style={{ transform: `scaleX(${dbMeterRatio})` }}
            />
          </div>
        ) : null,
    },
    {
      name: isVi ? "Hệ thống gửi Email" : "Email delivery",
      desc: isVi ? "Mã OTP xác thực, đặt lại mật khẩu và lời mời" : "Verification OTPs, password resets, and invitations",
      Icon: Mail,
      status: health ? health.checks.email.status : null,
      metric: health
        ? health.checks.email.status === "down"
          ? isVi
            ? "Không đăng nhập được máy chủ mail"
            : "Cannot sign in to the mail server"
          : health.checks.email.delivery === "smtp"
          ? isVi
            ? "Đang gửi qua SMTP"
            : "Delivering via SMTP"
          : isVi
            ? "Chế độ log server (chưa bật SMTP)"
            : "Logged to server console (SMTP off)"
        : error
          ? isVi
            ? "Không xác định"
            : "Unknown"
          : undefined,
    },
  ];

  const copyDiagnostics = async () => {
    const payload = {
      checkedAt: checkedAt?.toISOString() ?? null,
      error: error || null,
      health,
      recentProbes: probes,
    };
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      setCopiedJson(true);
      window.setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="space-y-8">
      {/* Overall Status Hero Card */}
      <div
        role="status"
        aria-live="polite"
        className={cn(
          "flex flex-wrap items-center gap-4 rounded-2xl border bg-gradient-to-r to-transparent p-5 shadow-[var(--shadow-card)] sm:p-6",
          overall ? TONE[overall].banner : "border-border from-elevated",
        )}
      >
        <span className="relative flex size-12 shrink-0 items-center justify-center rounded-full bg-surface ring-1 ring-border">
          {overall ? (
            <>
              {overall === "operational" && (
                <span className={cn("absolute inset-0 animate-ping rounded-full opacity-20", TONE[overall].dot)} aria-hidden="true" />
              )}
              {React.createElement(TONE[overall].Icon, { className: cn("size-6", TONE[overall].text), "aria-hidden": true })}
            </>
          ) : (
            <Loader2 className="size-6 animate-spin text-muted-foreground" aria-hidden="true" />
          )}
        </span>

        <div className="min-w-0 flex-1">
          <div className="text-lg font-semibold text-foreground">{headline.title}</div>
          <div className="mt-0.5 text-sm text-muted-foreground">
            {headline.sub}
            {checkedAt && (
              <span suppressHydrationWarning className="tabular">
                {" "}
                · {isVi ? "Kiểm tra lúc" : "Checked"} {checkedAt.toLocaleTimeString()}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            aria-pressed={!autoRefresh}
            onClick={() => setAutoRefresh((v) => !v)}
          >
            {autoRefresh ? <Pause className="size-3.5" aria-hidden="true" /> : <Play className="size-3.5" aria-hidden="true" />}
            {autoRefresh ? (isVi ? "Tạm dừng tự check" : "Pause auto") : isVi ? "Bật tự check" : "Resume auto"}
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => void check()} disabled={loading}>
            {loading ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <RefreshCw className="size-3.5" aria-hidden="true" />}
            {isVi ? "Làm mới" : "Refresh"}
          </Button>
        </div>
      </div>

      {/* Component Health Grid (with Skeleton fallback on initial mount) */}
      <section aria-labelledby="components-h">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="components-h" className="text-base font-semibold text-foreground">
            {isVi ? "Thành phần hệ thống" : "Components"}
          </h2>
          <span className="text-xs text-faint">
            {autoRefresh
              ? isVi
                ? "Tự động kiểm tra mỗi 30 giây khi tab đang mở"
                : "Auto-refreshes every 30s while tab is visible"
              : isVi
                ? "Đang tạm dừng tự động làm mới"
                : "Auto-refresh paused"}
          </span>
        </div>

        {loading && !health && !error ? (
          <ul className="grid gap-3 sm:grid-cols-2" aria-busy="true" aria-label={t("Loading component status")}>
            {[0, 1, 2, 3].map((i) => (
              <li key={i} className="rounded-xl border border-border bg-surface p-4">
                <div className="flex items-start gap-3">
                  <div className="skeleton size-9 rounded-lg" />
                  <div className="flex-1 space-y-2">
                    <div className="skeleton h-4 w-32 rounded" />
                    <div className="skeleton h-3 w-48 rounded" />
                  </div>
                  <div className="skeleton h-6 w-24 rounded-full" />
                </div>
                <div className="mt-4 border-t border-border pt-3">
                  <div className="skeleton h-3 w-40 rounded" />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {cards.map((c) => {
              const tone = c.status ? TONE[c.status] : null;
              const badgeVariant =
                c.status === "operational" ? "pass" : c.status === "degraded" ? "flaky" : c.status === "down" ? "fail" : "outline";
              return (
                <li
                  key={c.name}
                  className="rounded-xl border border-border bg-surface p-4 transition-[border-color,box-shadow] duration-150 hover:border-border-strong hover:shadow-[var(--shadow-card)]"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border-strong bg-elevated text-muted-foreground">
                      <c.Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-foreground">{c.name}</div>
                      <div className="text-xs text-muted-foreground">{c.desc}</div>
                    </div>
                    <Badge variant={badgeVariant}>
                      {tone ? (
                        <tone.Icon className="size-3" aria-hidden="true" />
                      ) : (
                        <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                      )}
                      {tone ? (isVi ? tone.labelVi : tone.labelEn) : isVi ? "Đang kiểm" : "Checking"}
                    </Badge>
                  </div>
                  <div className="mt-3 border-t border-border pt-3 text-xs text-muted-foreground tabular">
                    {c.metric ?? "—"}
                    {c.extra}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Live Session Probes (strictly real client-observed probes since page open) */}
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Activity className="size-4 text-primary" aria-hidden="true" />
              {isVi ? "Nhật ký probe trực tiếp trong phiên này" : "Live probes recorded in this session"}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {isVi
                ? "Chỉ ghi nhận các lần gọi GET /health thực tế kể từ lúc bạn mở trang (không tạo số liệu giả)."
                : "Shows only real GET /health responses observed since opening this page — no simulated history."}
            </p>
          </div>
          <span className="tabular font-mono text-xs text-faint">
            {probes.length} / {MAX_SESSION_PROBES}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-end gap-2">
          {probes.map((p) => {
            const tone = TONE[p.status];
            const ratio = p.latencyMs != null ? Math.min(1, Math.max(0.2, p.latencyMs / 100)) : 1;
            return (
              <div
                key={p.id}
                title={`${p.at} · ${isVi ? tone.labelVi : tone.labelEn} · DB ${p.latencyMs ?? "—"} ms · HTTP ${p.roundTripMs} ms`}
                className="flex flex-col items-center gap-1.5 rounded-lg border border-border bg-elevated/50 px-2.5 py-2"
              >
                <div className="flex h-7 items-end">
                  <span
                    className={cn("w-2.5 origin-bottom rounded-sm transition-transform", tone.bar)}
                    style={{ height: "28px", transform: `scaleY(${ratio})` }}
                    aria-hidden="true"
                  />
                </div>
                <span className="tabular font-mono text-2xs text-foreground">
                  {p.latencyMs != null ? `${p.latencyMs}ms` : "ERR"}
                </span>
                <span className="tabular font-mono text-2xs text-faint">{p.at}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Architecture Diagnostics & Incident Policy */}
      <div className="grid gap-3 sm:grid-cols-2">
        <section className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="text-sm font-semibold text-foreground">
            {isVi ? "Cơ chế kiểm tra & Ngưỡng cảnh báo" : "How these checks & thresholds work"}
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {isVi
              ? `Trình duyệt gọi endpoint công khai GET /health trên API. API thực hiện ping PostgreSQL (độ trễ > ${DB_SLOW_MS} ms được đánh dấu Degraded, quá ${DB_TIMEOUT_MS} ms được đánh dấu Down) và đăng nhập thử vào máy chủ mail (không gửi thư, kết quả giữ 5 phút).`
              : `Your browser polls the public GET /health endpoint. The API measures a PostgreSQL round-trip (latency > ${DB_SLOW_MS} ms marks Degraded, > ${DB_TIMEOUT_MS} ms timeout marks Down) and signs in to the mail server without sending anything (remembered for 5 minutes).`}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => void copyDiagnostics()}>
              {copiedJson ? <Check className="size-3.5 text-pass" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
              {copiedJson ? (isVi ? "Đã chép JSON" : "Copied JSON") : isVi ? "Chép Diagnostic JSON" : "Copy Diagnostic JSON"}
            </Button>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <History className="size-4 text-muted-foreground" aria-hidden="true" />
            {isVi ? "Lịch sử sự cố & Báo lỗi" : "Incident history & reporting"}
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {isVi
              ? "Hệ thống hiện hiển thị trạng thái trực tiếp theo thời gian thực (chưa lưu kho lịch sử sự cố dài hạn). Nếu bạn gặp lỗi mà bảng này chưa ghi nhận, hãy gửi kèm Diagnostic JSON cho đội kỹ thuật."
              : "Veriqa currently reports real-time status without a historical incident archive. If you experience an issue not reflected here, attach the Diagnostic JSON and reach out to us."}
          </p>
          <div className="mt-4">
            <Button asChild variant="secondary" size="sm">
              <a href={`mailto:${LEGAL.contactEmail}?subject=Veriqa%20Status%20Report`}>
                {isVi ? "Báo cáo sự cố qua Email" : "Report an incident"}
              </a>
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
