import * as React from "react";
import * as logos from "./brand-logos";

/* Marks of the tools Veriqa works with (landing page, sign-in panel, Settings). Only list integrations that really exist. */

export type Brand = { name: string; Mark: React.ComponentType<{ className?: string }> };

function brand(name: string, logo: logos.Logo): Brand {
  function Mark({ className }: { className?: string }) {
    // gradients get their own ids: a hidden copy of a logo must not own the one a visible copy points to
    const id = React.useId().replace(/\W/g, "");
    const body = logo.body.replace(/(id='|url\(#)/g, `$1${id}`);
    return <svg viewBox={`0 0 ${logo.w} ${logo.h}`} className={className} aria-hidden dangerouslySetInnerHTML={{ __html: body }} />;
  }
  return { name, Mark };
}

export const BRANDS = {
  playwright: brand("Playwright", logos.playwright),
  cypress: brand("Cypress", logos.cypress),
  jest: brand("Jest", logos.jest),
  vitest: brand("Vitest", logos.vitest),
  pytest: brand("pytest", logos.pytest),
  junit: brand("JUnit", logos.junit),
  robot: brand("Robot Framework", logos.robot),
  dotnet: brand(".NET", logos.dotnet),
  go: brand("Go", logos.go),
  php: brand("PHPUnit", logos.php),
  github: brand("GitHub", logos.github),
  gitlab: brand("GitLab CI", logos.gitlab),
  jenkins: brand("Jenkins", logos.jenkins),
  slack: brand("Slack", logos.slack),
  notion: brand("Notion", logos.notion),
  jira: brand("Jira", logos.jira),
  linear: brand("Linear", logos.linear),
  excel: brand("Excel / CSV", logos.excel),
  mcp: brand("MCP", logos.mcp),
} satisfies Record<string, Brand>;
