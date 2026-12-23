import type { Metadata } from "next";
import { ContactContent } from "@/components/legal/contact-content";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Talk to the Veriqa team: demos, product support, billing, security and privacy. We reply within one business day.",
};

export default function ContactPage() {
  return <ContactContent />;
}
