// The code editor is served by our own app (public/monaco), not from a CDN. The copy is git-ignored.
import { cpSync, existsSync, rmSync } from "node:fs";

const from = "node_modules/monaco-editor/min/vs";
const to = "public/monaco/vs";
if (existsSync(from)) {
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
}
