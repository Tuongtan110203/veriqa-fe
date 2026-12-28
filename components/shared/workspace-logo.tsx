"use client";
import * as React from "react";
import { logoSrc } from "@/lib/api/workspaces.api";
import { initials } from "@/lib/session";
import { cn } from "@/lib/utils";
import { rem } from "@/lib/root-scale";

/** The workspace's uploaded logo, or its coloured initials. */
export function WorkspaceLogo({
  ws,
  size = 28,
  className,
}: {
  ws: { name: string; color: string | null; logoUrl?: string | null } | null | undefined;
  size?: number;
  className?: string;
}) {
  const [broken, setBroken] = React.useState(false);
  const src = logoSrc(ws?.logoUrl);
  const radius = Math.round(size * 0.25);
  if (src && !broken)
    return (
      // eslint-disable-next-line @next/next/no-img-element -- served by the API with the session cookie
      <img
        src={src}
        alt={ws?.name ?? "Workspace"}
        width={size}
        height={size}
        onError={() => setBroken(true)}
        className={cn("shrink-0 bg-elevated object-cover", className)}
        style={{ width: rem(size), height: rem(size), borderRadius: radius }}
      />
    );
  return (
    <span
      className={cn("flex shrink-0 items-center justify-center font-bold text-white", className)}
      style={{ width: rem(size), height: rem(size), borderRadius: radius, fontSize: rem(Math.max(9, Math.round(size * 0.38))), background: ws?.color ?? "var(--faint)" }}
    >
      {ws ? initials(ws.name) : "–"}
    </span>
  );
}

/** Centre-crops an image file to a square and scales it to `size` px PNG (keeps transparency). */
export async function squareImage(file: File, size = 256): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const side = Math.min(bmp.width, bmp.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  canvas.getContext("2d")!.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, size, size);
  return await new Promise<Blob>((ok, bad) => canvas.toBlob((b) => (b ? ok(b) : bad(new Error("Couldn't read the image"))), "image/png"));
}
