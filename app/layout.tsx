import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { Providers } from "./providers";
import { ShellSwitch } from "@/components/layout/shell-switch";
import { GoogleAnalytics } from "@/components/layout/google-analytics";
import "./globals.css";

// Inter has the Vietnamese letters; one variable file covers every weight
const inter = Inter({ variable: "--font-inter", subsets: ["latin", "latin-ext", "vietnamese"], display: "swap" });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "Veriqa", template: "%s · Veriqa" },
  description: "Your AI-Powered QA Engineering Platform",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrains.variable}`} suppressHydrationWarning>
      <body className="antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground">
          Skip to content
        </a>
        <Providers>
          <ShellSwitch>{children}</ShellSwitch>
        </Providers>
        <GoogleAnalytics />
      </body>
    </html>
  );
}
