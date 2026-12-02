import { mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const temporary = mkdtempSync(join(tmpdir(), "diorama-cli-package-"));
const metadata = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
try {
  execFileSync("pnpm", ["--filter", "@bydiorama/ui", "pack", "--pack-destination", temporary], { cwd: root, stdio: "pipe" });
  const tarball = join(temporary, `bydiorama-ui-${metadata.version}.tgz`);
  const revision = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
  const run = args => execFileSync("npm", ["exec", "--offline", "--yes", `--package=${tarball}`, "--", "bydiorama-ui", ...args], { cwd: temporary, encoding: "utf8" });
  writeFileSync(join(temporary, "package.json"), JSON.stringify({ name: "cli-smoke-consumer", private: true }));
  run(["init", "--src", "src"]);
  assert(existsSync(join(temporary, "ui.config.json")));
  assert(!existsSync(join(temporary, "components.json")), "Owned installation must work without shadcn configuration.");
  run(["add", "button", "--registry-path", root, "--revision", revision]);
  const button = join(temporary, "src/ui/button.tsx");
  assert(existsSync(button)); assert(existsSync(join(temporary, "src/lib/cn.ts")));
  assert(existsSync(join(temporary, "ui.lock.json")));
  const sync = JSON.parse(run(["sync", "--json", "--registry-path", root]));
  assert(sync.every(item => item.status === "current"));
  const edited = readFileSync(button, "utf8") + "\n// Consumer-owned edit.\n";
  writeFileSync(button, edited);
  run(["add", "button", "--registry-path", root, "--revision", revision]);
  assert.equal(readFileSync(button, "utf8"), edited);
  // The MCP server reads data/ from the package; a tarball without it fails here.
  const mcp = execFileSync("npm", ["exec", "--offline", "--yes", `--package=${tarball}`, "--", "bydiorama-ui", "mcp"], {
    cwd: temporary, encoding: "utf8",
    input: `${JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "ui_get", arguments: { names: ["button"] } } })}\n`,
  });
  const buttonPage = JSON.parse(mcp.trim().split("\n").at(-1)).result.content[0].text;
  assert.match(buttonPage, /^# Button: design/);
  // The edited Button is this project's now, and its page says so (ADR 0033).
  assert.match(buttonPage, /> Changed in this project: `src\/ui\/button\.tsx`/);
  // A preset needs no checkout: the tokens are compiled into the CLI.
  run(["theme", "--preset", "hockney", "--out", "src/styles/theme.css"]);
  assert.equal(JSON.parse(readFileSync(join(temporary, "ui.config.json"), "utf8")).theme.preset, "hockney");
  const index = execFileSync("npm", ["exec", "--offline", "--yes", `--package=${tarball}`, "--", "bydiorama-ui", "mcp"], {
    cwd: temporary, encoding: "utf8",
    input: `${JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "ui_index", arguments: {} } })}\n`,
  });
  assert.match(JSON.parse(index.trim().split("\n").at(-1)).result.content[0].text, /read from src\/styles\/theme\.css \(generated from the hockney preset/);
  console.log("Packed npx CLI: owned init, dependency installation, provenance, sync, local edit preservation, theme --preset and the MCP server's project view passed.");
} finally { rmSync(temporary, { recursive: true, force: true }); }
