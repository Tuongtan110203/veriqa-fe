import type { Metadata } from "next";
import { ContactContent } from "@/components/legal/contact-content";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Reach Veriqa technical support, security disclosure, privacy requests, or enterprise onboarding.",
};

export default function ContactPage() {
  return <ContactContent />;
}
