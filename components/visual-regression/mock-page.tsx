"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
import type { Scenario } from "./visual-data";

export const DESIGN = { desktop: { w: 640, h: 400 }, mobile: { w: 260, h: 520 } } as const;

/** Scales a fixed-size design canvas to fit its container width. */
export function ScaledFrame({
  device,
  children,
  className,
}: {
  device: "desktop" | "mobile";
  children: React.ReactNode;
  className?: string;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [scale, setScale] = React.useState(1);
  const d = DESIGN[device];
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / d.w));
    ro.observe(el);
    return () => ro.disconnect();
  }, [d.w]);
  return (
    <div ref={ref} className={cn("relative w-full overflow-hidden", className)} style={{ aspectRatio: `${d.w} / ${d.h}` }}>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: d.w, height: d.h, transform: `scale(${scale})` }}>
        {children}
      </div>
    </div>
  );
}

const A = ({ x, y, w, h, className, children, style }: { x: number; y: number; w?: number; h?: number; className?: string; children?: React.ReactNode; style?: React.CSSProperties }) => (
  <div className={cn("absolute", className)} style={{ left: x, top: y, width: w, height: h, ...style }}>
    {children}
  </div>
);

/** Fake app screens (light UI, like a real captured screenshot). */
export function MockPage({ scenario, version }: { scenario: Scenario; version: "baseline" | "current" }) {
  const cur = version === "current";
  const base = "absolute inset-0 select-none bg-[#f5f6f8] font-sans text-[#111]";

  if (scenario === "checkout") {
    const shift = cur ? 26 : 0;
    return (
      <div className={base}>
        <A x={0} y={0} w={640} h={40} className="flex items-center gap-4 bg-white px-6 shadow-[0_1px_0_#e5e7eb]">
          <span className="text-[13px] font-bold text-[#0b5cff]">VinaPay</span>
          {["Home", "Pay", "Transfer", "History"].map((n) => <span key={n} className="text-[10px] text-[#667]">{n}</span>)}
          <span className="ml-auto size-5 rounded-full bg-[#dfe3ea]" />
        </A>
        <A x={24} y={64} w={360} h={300} className="rounded-md bg-white p-4 shadow-sm">
          <div className="mb-3 text-[12px] font-semibold">Your order · 3 items</div>
          {[["Highlands Coffee – Phin Sữa Đá", "65.000 ₫"], ["Bánh mì thịt nướng", "35.000 ₫"], ["Trà sen vàng (L)", "59.000 ₫"]].map(([n, p]) => (
            <div key={n} className="mb-3 flex items-center gap-3 border-b border-[#eef0f3] pb-3">
              <span className="size-10 rounded bg-[#eceef2]" />
              <span className="flex-1 text-[10px]">{n}<span className="mt-1 block h-1.5 w-16 rounded bg-[#eceef2]" /></span>
              <span className="text-[10px] font-medium">{p}</span>
            </div>
          ))}
        </A>
        <A x={404} y={64} w={212} h={300} className="rounded-md bg-white shadow-sm" />
        <A x={416} y={80} className="text-[12px] font-semibold">Payment summary</A>
        <A x={416} y={112} w={188} className="flex justify-between text-[10px] text-[#556]"><span>Subtotal</span><span>159.000 ₫</span></A>
        <A x={416} y={134} w={188} className="flex justify-between text-[10px] text-[#556]"><span>Service fee</span><span>1.100 ₫</span></A>
        {cur && (
          <A x={416} y={158} w={188} h={22} className="flex items-center rounded border border-dashed border-[#ff6a3d] px-2 text-[9px] text-[#ff6a3d]">
            🎟 SALE11 applied · −20.000 ₫
          </A>
        )}
        <A x={416} y={170 + shift} w={188} className="flex justify-between border-t border-[#eef0f3] pt-2 text-[12px] font-bold">
          <span>Total</span><span>{cur ? "140.100 ₫" : "160.100 ₫"}</span>
        </A>
        <A x={416} y={214 + shift} w={188} h={32} className="flex items-center justify-center rounded-md text-[11px] font-semibold text-white" style={{ background: cur ? "#ff6a3d" : "#0b5cff" }}>
          Pay now
        </A>
        <A x={416} y={300} w={188} className="text-center text-[9px] text-[#889]">Secured by NAPAS · PCI DSS</A>
        <A x={416} y={336} className="text-[9px] text-[#889]">Price updated {cur ? "09:58:47" : "09:41:12"}</A>
      </div>
    );
  }

  if (scenario === "history") {
    return (
      <div className={base}>
        <A x={0} y={0} w={640} h={40} className="flex items-center gap-4 bg-white px-6 shadow-[0_1px_0_#e5e7eb]">
          <span className="text-[13px] font-bold text-[#0b5cff]">VinaPay</span>
          <span className="text-[10px] font-medium">Transaction history</span>
        </A>
        <A x={24} y={56} className="text-[9px] uppercase tracking-wide text-[#889]">Date</A>
        <A x={140} y={56} className="text-[9px] uppercase tracking-wide text-[#889]">Description</A>
        <A x={520} y={56} className="text-[9px] uppercase tracking-wide text-[#889]">Amount</A>
        {Array.from({ length: 8 }).map((_, i) => (
          <A key={i} x={16} y={80 + i * 34} w={608} h={30} className="flex items-center rounded bg-white px-2 text-[10px]">
            <span className="w-[116px] text-[#667]">{cur ? `${i + 3} days ago` : `${i + 2} days ago`}</span>
            <span className="flex-1">{["Highlands Coffee", "Top-up from VCB", "EVN electricity", "Transfer to Bao", "Grab ride", "Shopee order", "Netflix", "Circle K"][i]}</span>
            <span className={cn("font-medium", i === 1 ? "text-[#12b76a]" : "")}>{i === 1 ? "+2.000.000 ₫" : `−${(i + 1) * 37}.000 ₫`}</span>
          </A>
        ))}
      </div>
    );
  }

  if (scenario === "login") {
    return (
      <div className={base}>
        <A x={0} y={0} w={320} h={400} className="bg-[#0b5cff]" />
        <A x={40} y={150} className="text-[22px] font-bold text-white">VinaPay</A>
        <A x={40} y={184} w={240} className="text-[10px] text-white/80">Thanh toán nhanh, an toàn mọi lúc.</A>
        <A x={380} y={110} className="text-[15px] font-semibold">Sign in</A>
        <A x={380} y={146} w={220} h={30} className="rounded border border-[#d5d8de] bg-white px-2 pt-2 text-[10px] text-[#889]">Phone number</A>
        <A x={380} y={186} w={220} h={30} className="rounded border border-[#d5d8de] bg-white px-2 pt-2 text-[10px] text-[#889]">PIN</A>
        <A x={380} y={230} w={220} h={32} className="flex items-center justify-center rounded bg-[#0b5cff] text-[11px] font-semibold text-white">Continue</A>
      </div>
    );
  }

  // mobile scenarios
  const statusBar = (
    <A x={0} y={0} w={260} h={20} className="flex items-center justify-between bg-white px-4 text-[8px]">
      <span>9:41</span><span>●●● ▮</span>
    </A>
  );

  if (scenario === "qr") {
    return (
      <div className={base}>
        {statusBar}
        <A x={0} y={20} w={260} h={36} className="flex items-center bg-white px-4 text-[11px] font-semibold">Scan result</A>
        <A x={16} y={72} w={228} h={150} className="flex flex-col items-center justify-center rounded-lg bg-white shadow-sm">
          <span className="size-10 rounded-full bg-[#e8efff]" />
          <span className="mt-2 text-[11px] font-semibold">Highlands Coffee – Q.1</span>
          <span className="text-[9px] text-[#889]">VietQR · 9704 **** 2210</span>
        </A>
        <A x={16} y={236} w={228} h={40} className="rounded-lg bg-white px-3 pt-2 text-[9px] text-[#889]">Amount<div className="text-[13px] font-bold text-[#111]">65.000 ₫</div></A>
        <A x={16} y={440} w={228} h={36} className="flex items-center justify-center rounded-lg bg-[#0b5cff] text-[11px] font-semibold text-white">Confirm payment</A>
      </div>
    );
  }

  // wallet
  return (
    <div className={base}>
      {statusBar}
      <A x={0} y={20} w={260} h={36} className="flex items-center justify-between bg-white px-4">
        <span className="text-[12px] font-bold text-[#0b5cff]">VinaPay</span>
        <span className="size-5 rounded-full bg-[#dfe3ea]" />
      </A>
      <A x={16} y={64} w={228} h={110} className="overflow-hidden rounded-xl bg-gradient-to-br from-[#0b5cff] to-[#4f8bff] p-4 text-white">
        <div className="text-[9px] opacity-80">Số dư khả dụng</div>
        <div className={cn("mt-2 truncate font-bold leading-none", cur ? "w-[196px] text-[26px]" : "text-[22px]")}>
          {cur ? "12.490.000.000 ₫" : "12.490.000 ₫"}
        </div>
        <div className="mt-4 text-[8px] opacity-80">•••• 2210 · Linked to VCB</div>
      </A>
      <A x={16} y={192} w={228} h={90} className="grid grid-cols-4 gap-2">
        {["Scan QR", "Top up", "Transfer", "Bills", "Mobile", "Shopping", "Travel", "More"].map((n) => (
          <div key={n} className="flex flex-col items-center gap-1">
            <span className="size-7 rounded-lg bg-white shadow-sm" />
            <span className="text-[7px] text-[#556]">{n}</span>
          </div>
        ))}
      </A>
      <A
        x={16}
        y={300}
        w={228}
        h={90}
        className="flex items-end rounded-xl p-3 text-[10px] font-bold text-white"
        style={{ background: cur ? "linear-gradient(135deg,#111,#e11d48)" : "linear-gradient(135deg,#ff9a3d,#ff6a3d)" }}
      >
        {cur ? "BLACK FRIDAY · Hoàn tiền 50%" : "11.11 · Giảm 30% hóa đơn điện"}
      </A>
      <A x={16} y={404} w={228} h={60} className="rounded-lg bg-white p-3">
        <div className="h-2 w-24 rounded bg-[#eceef2]" />
        <div className="mt-2 h-2 w-40 rounded bg-[#eceef2]" />
      </A>
      <A x={0} y={480} w={260} h={40} className="flex items-center justify-around bg-white text-[7px] text-[#889]">
        {["Home", "History", "QR", "Offers", "Me"].map((n) => <span key={n}>{n}</span>)}
      </A>
    </div>
  );
}
