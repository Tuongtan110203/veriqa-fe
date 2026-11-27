import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
      <div className="mb-4 flex size-12 items-center justify-center rounded-lg border border-border-strong bg-elevated text-muted-foreground">
        <Compass className="size-5" />
      </div>
      <p className="font-mono text-xs text-faint">404</p>
      <h1 className="mt-1 text-lg font-semibold">This page flew off the radar</h1>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">The run, test case or page you&apos;re looking for doesn&apos;t exist in this workspace.</p>
      <Button asChild className="mt-5">
        <Link href="/dashboard">Back to overview</Link>
      </Button>
    </div>
  );
}
