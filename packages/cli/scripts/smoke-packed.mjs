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
  assert.match(JSON.parse(mcp.trim().split("\n").at(-1)).result.content[0].text, /^# Button: design/);
  console.log("Packed npx CLI: owned init, dependency installation, provenance, sync, local edit preservation and the MCP server passed.");
} finally { rmSync(temporary, { recursive: true, force: true }); }
