import type { Metadata } from "next";
import { TermsContent } from "@/components/legal/terms-content";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Rules for using Veriqa: workspace roles, data ownership, AI review responsibilities, and GitHub CI integrations.",
};

export default function TermsPage() {
  return <TermsContent />;
}
