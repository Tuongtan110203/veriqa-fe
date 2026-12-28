import * as React from "react";
import { BadgeCheck, Bug, Check, CircleX, Compass, GitPullRequest, MousePointer2, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/*
 * Small looping pictures of what each agent does, drawn with the product's own colours.
 * `.scene-1` … `.scene-5` appear one after another and leave together (globals.css); they stand still, complete,
 * for people who asked for less motion, and pause under the pointer.
 */

const Window = ({ title, children }: { title: React.ReactNode; children: React.ReactNode }) => (
  <div aria-hidden className="agent-scene flex h-[16.25rem] flex-col overflow-hidden rounded-xl border border-border bg-surface text-left text-foreground">
    <div className="flex h-8 shrink-0 items-center gap-1.5 border-b border-border bg-elevated/60 px-3">
      {[0, 1, 2].map((i) => (
        <span key={i} className="size-2 rounded-full bg-border-strong" />
      ))}
      <span className="ml-2 min-w-0 truncate font-mono text-[0.65625rem] text-muted-foreground">{title}</span>
    </div>
    <div className="relative min-h-0 flex-1">{children}</div>
  </div>
);

const Tag = ({ tone, className, children }: { tone: "fail" | "pass" | "warn" | "ai"; className?: string; children: React.ReactNode }) => (
  <span
    className={cn(
      "inline-flex h-5 items-center gap-1 whitespace-nowrap rounded-md px-1.5 text-[0.65625rem] font-semibold",
      tone === "fail" && "bg-fail/10 text-fail",
      tone === "pass" && "bg-pass/10 text-pass",
      tone === "warn" && "bg-flaky/10 text-flaky",
      tone === "ai" && "bg-ai/10 text-ai",
      className,
    )}
  >
    {children}
  </span>
);

/** The agent moves through a shop and writes down what it did, until the total goes wrong. */
export function ExplorerScene({ vi }: { vi: boolean }) {
  const log: [string, boolean?][] = vi
    ? [["Mở /cart"], ["Nhập số lượng 0"], ["Bấm Thanh toán"], ["Tổng tiền hiện NaN", true]]
    : [["Opened /cart"], ["Typed 0 as quantity"], ["Clicked Checkout"], ["The total shows NaN", true]];
  return (
    <Window title="staging.shop.test/cart">
      <div className="grid h-full grid-cols-[1.25fr_1fr]">
        <div className="relative border-r border-border p-4">
          <div className="h-2.5 w-20 rounded bg-foreground/15" />
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-border p-2">
            <span className="size-8 rounded-md bg-primary/15" />
            <span className="grid flex-1 gap-1.5">
              <span className="h-2 w-4/5 rounded bg-foreground/15" />
              <span className="h-2 w-2/5 rounded bg-foreground/10" />
            </span>
            <span className="relative grid h-6 w-8 place-items-center rounded border border-border-strong font-mono text-[0.6875rem]">
              <span className="scene-swap-out absolute">1</span>
              <span className="scene-2">0</span>
            </span>
          </div>
          <div className="relative mt-3 flex items-center justify-between rounded-lg px-2 py-1.5 text-[0.75rem]">
            <span className="text-muted-foreground">{vi ? "Tổng cộng" : "Total"}</span>
            <span className="relative font-semibold">
              <span className="scene-swap-late absolute right-0">$24</span>
              <span className="scene-4 text-fail">$NaN</span>
            </span>
            <span className="scene-4 absolute inset-0 rounded-lg border-2 border-fail" />
          </div>
          <div className="mt-3 grid h-8 place-items-center rounded-lg bg-primary text-[0.71875rem] font-semibold text-primary-foreground">{vi ? "Thanh toán" : "Checkout"}</div>
          <span className="scene-cursor absolute">
            <MousePointer2 className="size-5 fill-foreground text-surface" strokeWidth={1.5} />
          </span>
        </div>
        <div className="flex flex-col gap-2 p-3">
          <p className="flex items-center gap-1.5 text-[0.6875rem] font-semibold text-ai">
            <Compass className="size-3.5" /> {vi ? "Nhật ký agent" : "Agent log"}
          </p>
          {log.map(([text, bad], i) => (
            <p key={text} className={cn(`scene-${i + 1}`, "flex items-start gap-1.5 text-[0.71875rem] leading-4", bad ? "font-semibold text-fail" : "text-muted-foreground")}>
              {bad ? <Bug className="mt-px size-3.5 shrink-0" /> : <Check className="mt-px size-3.5 shrink-0 text-pass" />} {text}
            </p>
          ))}
          <span className="scene-5 mt-auto">
            <Tag tone="ai">{vi ? "Đã tạo BUG-18" : "BUG-18 created"}</Tag>
          </span>
        </div>
      </div>
    </Window>
  );
}

/** A locator stops matching, the page is scanned, the renamed button is found and the fix goes out as a pull request. */
export function HealingScene({ vi }: { vi: boolean }) {
  return (
    <Window title="checkout.spec.ts">
      <div className="flex h-full flex-col gap-2 p-3">
        <div className="rounded-lg border border-fail/25 bg-fail/[0.05] px-3 py-2">
          <p className="flex items-center gap-1.5 text-[0.65625rem] font-semibold text-fail">
            <CircleX className="size-3.5" /> {vi ? "Không tìm thấy phần tử" : "Element not found"}
          </p>
          <p className="mt-0.5 truncate font-mono text-[0.6875rem]">getByRole(&apos;button&apos;, {"{"} name: &apos;Pay&apos; {"}"})</p>
        </div>
        <div className="relative shrink-0 overflow-hidden rounded-lg border border-border px-3 py-2">
          <div className="flex items-center gap-2 text-[0.65625rem] text-muted-foreground">
            {vi ? "Ảnh trang lúc lỗi" : "The page when it failed"}
            <span className="h-2 flex-1 rounded-full bg-foreground/[0.07]" />
            <span className="relative grid h-6 place-items-center rounded-md bg-foreground/10 px-2.5 text-[0.6875rem] font-semibold text-foreground">
              Confirm payment
              <span className="scene-2 absolute -inset-1 rounded-lg border-2 border-ai" />
            </span>
          </div>
          <span className="scene-scan absolute inset-y-0 w-10 border-r-2 border-ai bg-ai/10" />
        </div>
        <div className="scene-3 rounded-lg border border-pass/25 bg-pass/[0.05] px-3 py-2">
          <p className="flex items-center justify-between text-[0.65625rem] font-semibold text-pass">
            {vi ? "Locator mới" : "New locator"} <span className="tabular">94%</span>
          </p>
          <p className="mt-0.5 truncate font-mono text-[0.6875rem]">getByRole(&apos;button&apos;, {"{"} name: &apos;Confirm payment&apos; {"}"})</p>
        </div>
        <div className="mt-auto flex flex-wrap gap-2">
          <span className="scene-4">
            <Tag tone="ai">
              <GitPullRequest className="size-3" /> {vi ? "Mở PR #215" : "PR #215 opened"}
            </Tag>
          </span>
          <span className="scene-5">
            <Tag tone="pass">
              <BadgeCheck className="size-3" /> {vi ? "Chạy lại: đạt" : "Rerun passed"}
            </Tag>
          </span>
        </div>
      </div>
    </Window>
  );
}

/** Red tests gather into one group, and the group gets its cause. */
export function FailureScene({ vi }: { vi: boolean }) {
  const tests = ["PAY-12", "PAY-15", "PAY-21", "CART-7", "CART-9", "SHIP-3"];
  return (
    <Window title={vi ? "Lần chạy #128 · 6 test lỗi" : "Run #128 · 6 failed tests"}>
      <div className="flex h-full flex-col gap-2 p-3 sm:gap-3 sm:p-4">
        <div className="flex flex-wrap gap-1.5">
          {tests.map((name, i) => (
            <span key={name} className="scene-gather" style={{ animationDelay: `${i * 90}ms` }}>
              <Tag tone="fail" className="font-mono">
                {name}
              </Tag>
            </span>
          ))}
        </div>
        <div className="scene-2 rounded-lg border border-border px-3 py-2">
          <p className="flex items-center justify-between gap-2 text-[0.75rem] font-semibold">
            {vi ? "1 nhóm lỗi" : "1 failure group"} <Tag tone="warn">{vi ? "Môi trường" : "Environment"}</Tag>
          </p>
          <p className="mt-0.5 truncate font-mono text-[0.6875rem] text-fail">POST /payments → 503</p>
        </div>
        <div className="scene-3 flex-1 rounded-lg border border-ai-border bg-ai-soft/60 px-3 py-2">
          <p className="flex items-center justify-between text-[0.65625rem] font-semibold text-ai">
            <span className="flex items-center gap-1">
              <Sparkles className="size-3.5" /> {vi ? "Nguyên nhân gốc" : "Root cause"}
            </span>
            <span className="tabular">91%</span>
          </p>
          <p className="mt-1 text-[0.75rem] leading-[1.45]">
            {vi ? "Dịch vụ thanh toán ở staging ngừng lúc 09:14; cả 6 test đều gọi nó." : "The payment service on staging went down at 09:14; all six tests call it."}
          </p>
          <span className="scene-4 mt-1.5 block h-1 overflow-hidden rounded-full bg-ai/15">
            <span className="scene-fill block h-full rounded-full bg-ai" />
          </span>
        </div>
      </div>
    </Window>
  );
}

function Page({ vi, changed }: { vi: boolean; changed?: boolean }) {
  return (
    <div className="absolute inset-0 bg-surface p-4">
      <div className="flex items-center justify-between">
        <span className="h-3 w-16 rounded bg-primary/70" />
        <span className="flex gap-1.5">
          <span className="h-2 w-7 rounded bg-foreground/10" />
          <span className="h-2 w-7 rounded bg-foreground/10" />
        </span>
      </div>
      <div className="mt-3 h-14 rounded-lg bg-primary/10" />
      {changed && <div className="mt-2 grid h-5 place-items-center rounded bg-flaky/15 text-[0.59375rem] font-semibold text-flaky">{vi ? "Miễn phí giao hàng" : "Free delivery"}</div>}
      <div className="mt-2.5 grid grid-cols-3 gap-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded-lg border border-border p-1.5">
            <div className="h-7 rounded bg-foreground/[0.07]" />
            <div className={cn("mt-1.5 grid h-4 place-items-center rounded text-[0.53125rem] font-semibold text-white", changed && i === 1 ? "bg-fail" : "bg-primary")}>{vi ? "Mua" : "Buy"}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** The slider uncovers the new screenshot; what changed is told apart from what only moved. */
export function VisualScene({ vi }: { vi: boolean }) {
  return (
    <Window title="home.visual.png · 1280px">
      <Page vi={vi} />
      <div className="scene-wipe absolute inset-0">
        <Page vi={vi} changed />
      </div>
      <span className="scene-slider absolute inset-y-0 w-0.5 bg-primary">
        <span className="absolute left-1/2 top-1/2 grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-primary text-[0.625rem] font-bold text-primary-foreground">↔</span>
      </span>
      <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center gap-1.5 rounded-lg border border-border bg-surface p-1.5 shadow-card">
        <span className="scene-3">
          <Tag tone="fail">{vi ? "Nút đổi màu · Bug" : "Button colour · Bug"}</Tag>
        </span>
        <span className="scene-4">
          <Tag tone="warn">{vi ? "Dời xuống 28px" : "Moved down 28px"}</Tag>
        </span>
        <span className="scene-5 ml-auto flex gap-1.5">
          <Tag tone="pass">{vi ? "Duyệt" : "Approve"}</Tag>
          <Tag tone="fail">{vi ? "Báo bug" : "Report bug"}</Tag>
        </span>
      </div>
    </Window>
  );
}
