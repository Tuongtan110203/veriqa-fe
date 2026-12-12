import type { Metadata } from "next";
import { PrivacyContent } from "@/components/legal/privacy-content";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Veriqa collects, hashes, processes, and protects account data and QA workspace artifacts.",
};

export default function PrivacyPage() {
  return <PrivacyContent />;
}
