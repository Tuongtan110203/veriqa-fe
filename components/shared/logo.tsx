import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Veriqa mark — a "V" that is also a check-mark.
 * Left arm is dashed (test steps), right arm is solid (verified).
 * A small spark marks the AI. Blue → violet gradient = QA trust + AI.
 */
export function LogoMark({ className }: { className?: string }) {
  // one gradient id per mark: a hidden copy of the logo must not own the gradient the visible one points to
  const id = `vq-bg-${React.useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="0 0 32 32" fill="none" className={cn("size-7", className)} role="img" aria-label="Veriqa">
      <defs>
        <linearGradient id={id} x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2563eb" />
          <stop offset="1" stopColor="#7c3aed" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="30" height="30" rx="9" fill={`url(#${id})`} />
      <rect x="1.5" y="1.5" width="29" height="29" rx="8.5" stroke="#fff" strokeOpacity="0.14" />
      {/* dashed left arm: test steps */}
      <path d="M8 10.5 L13.6 22.2" stroke="#fff" strokeOpacity="0.75" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="0.1 4.4" />
      {/* solid right arm: verified */}
      <path d="M13.6 22.2 L22.6 8.6" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      {/* AI spark */}
      <path d="M24.4 19.6l.85 2.1 2.1.85-2.1.85-.85 2.1-.85-2.1-2.1-.85 2.1-.85z" fill="#e9d5ff" />
    </svg>
  );
}

export function Logo({ collapsed }: { collapsed?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark />
      {!collapsed && (
        <span className="text-[16px] font-semibold leading-none tracking-[-0.02em]">
          Veri<span className="bg-gradient-to-r from-[#3b82f6] to-[#a78bfa] bg-clip-text text-transparent">qa</span>
        </span>
      )}
    </div>
  );
}
