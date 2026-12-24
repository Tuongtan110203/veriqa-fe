"use client";

import * as React from "react";
import { api } from "@/lib/api/client";
import { AnnouncementBanner, type BannerTone } from "./announcement-banner";

type Announcement = { id: string; title: string; body: string; tone: BannerTone; linkUrl: string | null; linkLabel: string | null };

const KEY = "veriqa:dismissed-announcements";
const REFRESH_MS = 5 * 60_000;
const dismissed = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[];
  } catch {
    return [];
  }
};

/** Messages from the Veriqa team above the page; each can be closed (remembered on this device). */
export function AnnouncementsBar() {
  const [items, setItems] = React.useState<Announcement[]>([]);
  const [hidden, setHidden] = React.useState<string[]>([]);

  React.useEffect(() => {
    setHidden(dismissed());
    let alive = true;
    const load = () =>
      api<Announcement[]>("/announcements")
        .then((r) => alive && setItems(r))
        .catch(() => undefined);
    void load();
    const timer = window.setInterval(load, REFRESH_MS);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, []);

  const shown = items.filter((a) => !hidden.includes(a.id)).slice(0, 2);
  if (!shown.length) return null;
  const dismiss = (id: string) => {
    // keep only ids that still show, so the list never grows forever
    const next = [...hidden.filter((h) => items.some((a) => a.id === h)), id];
    setHidden(next);
    localStorage.setItem(KEY, JSON.stringify(next));
  };
  return (
    <div className="grid gap-1.5 px-4 pt-2.5 sm:px-6">
      {shown.map((a) => (
        <AnnouncementBanner key={a.id} title={a.title} body={a.body} tone={a.tone} linkUrl={a.linkUrl} linkLabel={a.linkLabel} onDismiss={() => dismiss(a.id)} />
      ))}
    </div>
  );
}
