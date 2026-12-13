#!/usr/bin/env node
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = process.cwd();
const errors = [];
const assert = (cond, msg) => {
  if (!cond) errors.push(msg);
};

// 1. Validate local preset against live opencode.ai/config.json strict rules (Mcp.LocalConfigEncoded additionalProperties: false)
const localAllowed = new Set(["type", "command", "cwd", "environment", "disabled", "codemode", "timeout", "protocol", "pool"]);
const remoteAllowed = new Set(["type", "url", "headers", "oauth", "disabled", "codemode", "timeout", "protocol", "pool"]);

const localPreset = JSON.parse(await fs.readFile(path.join(root, "presets", "opencode.local.json"), "utf8"));
const localSrv = localPreset.mcp?.servers?.["operate-center"];
assert(localSrv?.type === "local", "local preset must set type='local'");
assert(Array.isArray(localSrv?.command) && localSrv.command[0] === "npx", "local preset command must be array starting with npx");
assert(localSrv?.environment?.OPERATE_API_KEY === "{env:OPERATE_API_KEY}", "local preset must use {env:OPERATE_API_KEY}");
for (const k of Object.keys(localSrv || {})) {
  assert(localAllowed.has(k), `local preset has disallowed key '${k}' under Mcp.LocalConfigEncoded`);
}

const remotePreset = JSON.parse(await fs.readFile(path.join(root, "presets", "opencode.remote.json"), "utf8"));
const remoteSrv = remotePreset.mcp?.servers?.["operate-center"];
assert(remoteSrv?.type === "remote", "remote preset must set type='remote'");
assert(remoteSrv?.url === "https://operate.center/api/mcp/marketplace", "remote preset URL must target https://operate.center/api/mcp/marketplace");
assert(remoteSrv?.headers?.Authorization === "Bearer {env:OPERATE_API_KEY}", "remote preset Authorization must use {env:OPERATE_API_KEY}");
for (const k of Object.keys(remoteSrv || {})) {
  assert(remoteAllowed.has(k), `remote preset has disallowed key '${k}' under Mcp.RemoteConfigEncoded`);
}

// 2. Validate SKILL.md frontmatter + v2.0.0 safety/policy contract
const skillMd = await fs.readFile(path.join(root, "skill", "operate-center", "SKILL.md"), "utf8");
assert(skillMd.startsWith("---\n") && skillMd.includes("name: operate-center"), "SKILL.md frontmatter missing");
for (const phrase of ["untrusted data", "confirmation_intent", "7-calendar-day", "payout_verified", "SHA-256"]) {
  assert(skillMd.toLowerCase().includes(phrase.toLowerCase()), `SKILL.md missing required policy clause: ${phrase}`);
}

// 3. Test CLI installer merge preserving pre-existing user config
const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "opencode-operate-test-"));
try {
  await fs.writeFile(
    path.join(tmpDir, "opencode.json"),
    JSON.stringify({ mcp: { servers: { existing: { type: "local", command: ["echo", "ok"] } } }, command: { custom: { template: "hi" } } }),
    "utf8"
  );
  const cli = path.join(root, "bin", "opencode-operate-center.mjs");
  const dryOut = execFileSync("node", [cli, "init", "--dry-run", "--dir", tmpDir], { encoding: "utf8" });
  assert(dryOut.includes("[dry-run]"), "--dry-run must report dry-run");

  execFileSync("node", [cli, "init", "--dir", tmpDir], { encoding: "utf8" });
  const merged = JSON.parse(await fs.readFile(path.join(tmpDir, "opencode.json"), "utf8"));
  assert(Boolean(merged.mcp?.servers?.existing), "installer must preserve existing MCP servers");
  assert(Boolean(merged.mcp?.servers?.["operate-center"]), "installer must add operate-center MCP server");
  assert(Boolean(merged.command?.custom) && Boolean(merged.command?.["operate-onboard"]), "installer must preserve existing commands and add operate commands");
  const copiedSkill = await fs.readFile(path.join(tmpDir, "skill", "operate-center", "SKILL.md"), "utf8");
  assert(copiedSkill.includes("Operate.Center"), "installer must copy SKILL.md");
} finally {
  await fs.rm(tmpDir, { recursive: true, force: true });
}

if (errors.length > 0) {
  console.error("OpenCode package validation FAILED:\n- " + errors.join("\n- "));
  process.exit(1);
}
console.log("OpenCode package validation PASSED (strict opencode.ai/config.json schema, local+remote presets, SKILL.md, safe merge CLI).");
