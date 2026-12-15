import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/landing-page";

export const metadata: Metadata = {
  title: "Veriqa — Modern QA & Test Engineering Platform",
  description:
    "Turn requirements into review-ready test cases, run Playwright across GitHub PRs, and pinpoint real root causes with AI.",
};

export default function Home() {
  return <LandingPage />;
}
