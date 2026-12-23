import { api } from "./client";

export type ContactTopic = "sales" | "support" | "billing" | "security" | "privacy" | "other";

/** The website's contact form (no sign-in needed): emails the Veriqa team, the sender gets a copy. */
export const contactApi = {
  send: (body: { topic: ContactTopic; name: string; email: string; company?: string; message: string; locale?: "en" | "vi"; website?: string }) =>
    api<{ sent: boolean }>("/contact", { body }),
};
