"use client";
import * as React from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

/**
 * Full-screen viewer for one image (lightbox). Closes on Esc, the × button or a click outside the picture.
 * Works with normal URLs and data URLs (uploaded avatars).
 */
export function ImageViewer({
  src,
  alt,
  caption,
  open,
  onOpenChange,
  downloadName,
}: {
  src: string;
  alt: string;
  caption?: React.ReactNode;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  /** Shows a download button saving under this file name. */
  downloadName?: string;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 p-6 outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-[0.97]"
          onClick={(e) => e.target === e.currentTarget && onOpenChange(false)}
        >
          <DialogPrimitive.Title className="sr-only">{alt}</DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">{t("Enlarged image. Press Escape to close.")}</DialogPrimitive.Description>
          <div className="absolute right-4 top-4 flex gap-2">
            {downloadName && (
              <Button asChild size="icon" variant="secondary" aria-label={t("Download image")}>
                <a href={src} download={downloadName}><Download /></a>
              </Button>
            )}
            <DialogPrimitive.Close asChild>
              <Button size="icon" variant="secondary" aria-label={t("Close")}><X /></Button>
            </DialogPrimitive.Close>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element -- data URLs, nothing to optimise */}
          <img
            src={src}
            alt={alt}
            className="max-h-[78vh] max-w-[min(90vw,720px)] rounded-xl object-contain shadow-2xl ring-1 ring-white/10"
          />
          {caption && <div className="text-center text-sm text-white/80">{caption}</div>}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/** An avatar that opens the photo large when clicked (plain initials stay non-interactive). */
export function ZoomableAvatar({
  src,
  name,
  caption,
  children,
  className,
}: {
  src?: string | null;
  name: string;
  caption?: React.ReactNode;
  /** The avatar to render (e.g. <Avatar … />). */
  children: React.ReactNode;
  className?: string;
}) {
  const [open, setOpen] = React.useState(false);
  if (!src) return <>{children}</>;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("View {0}'s photo", { 0: String(name) })}
        title={t("View photo")}
        className={cn("shrink-0 cursor-zoom-in rounded-full transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background", className)}
      >
        {children}
      </button>
      <ImageViewer
        src={src}
        alt={t("{0}'s photo", { 0: String(name) })}
        caption={caption ?? name}
        open={open}
        onOpenChange={setOpen}
        downloadName={`${name.replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase()}-avatar.${(/^data:image\/(\w+)/.exec(src)?.[1] ?? "png").replace("jpeg", "jpg")}`}
      />
    </>
  );
}
