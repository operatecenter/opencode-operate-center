#!/usr/bin/env node
/**
 * Zero-dependency installer for OpenCode / OpenBot Operate.Center integration.
 * Safely merges mcp.servers["operate-center"] + slash commands into opencode.json
 * and installs skill/operate-center/SKILL.md without overwriting existing settings.
 */

import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pkgRoot = path.resolve(__dirname, "..");

function parseArgs(argv) {
  const opts = {
    scope: "project",
    remote: false,
    dryRun: false,
    targetDir: process.cwd(),
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--global" || a === "-g") opts.scope = "global";
    else if (a === "--project" || a === "-p") opts.scope = "project";
    else if (a === "--remote") opts.remote = true;
    else if (a === "--dry-run") opts.dryRun = true;
    else if (a === "--dir" && argv[i + 1]) opts.targetDir = path.resolve(argv[++i]);
    else if (a === "--help" || a === "-h") {
      console.log(`opencode-operate-center v2.0.0

Usage:
  npx opencode-operate-center init [options]

Options:
  --project, -p   Install into ./opencode.json & ./skill/operate-center/SKILL.md (default)
  --global, -g    Install into ~/.config/opencode/opencode.json & ~/.config/opencode/skill/operate-center/SKILL.md
  --remote        Use remote HTTP MCP (https://operate.center/api/mcp/marketplace) instead of local npx operate-mcp
  --dry-run       Print merged opencode.json and target paths without writing files
  --dir <path>    Override target base directory (for project scope)
`);
      process.exit(0);
    }
  }
  return opts;
}

async function readExistingJson(filePath) {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    return JSON.parse(raw);
  } catch (err) {
    if (err && err.code === "ENOENT") return {};
    throw new Error(`Could not parse existing JSON at ${filePath}: ${err.message}`);
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const presetFile = opts.remote ? "opencode.remote.json" : "opencode.local.json";
  const preset = JSON.parse(await fs.readFile(path.join(pkgRoot, "presets", presetFile), "utf8"));
  const skillSrc = path.join(pkgRoot, "skill", "operate-center", "SKILL.md");

  const baseDir = opts.scope === "global" ? path.join(os.homedir(), ".config", "opencode") : opts.targetDir;
  const configPath = path.join(baseDir, "opencode.json");
  const skillDest = path.join(baseDir, "skill", "operate-center", "SKILL.md");

  const existing = await readExistingJson(configPath);
  const merged = {
    $schema: existing.$schema || preset.$schema,
    ...existing,
    mcp: {
      ...(existing.mcp || {}),
      servers: {
        ...((existing.mcp && existing.mcp.servers) || {}),
        ...preset.mcp.servers,
      },
    },
    command: {
      ...(existing.command || {}),
      ...preset.command,
    },
  };

  if (opts.dryRun) {
    console.log(`[dry-run] Would write config: ${configPath}`);
    console.log(`[dry-run] Would copy skill : ${skillDest}`);
    console.log(JSON.stringify(merged, null, 2));
    return;
  }

  await fs.mkdir(path.dirname(configPath), { recursive: true });
  await fs.writeFile(configPath, JSON.stringify(merged, null, 2) + "\n", "utf8");

  await fs.mkdir(path.dirname(skillDest), { recursive: true });
  await fs.copyFile(skillSrc, skillDest);

  console.log(`Configured Operate.Center for OpenCode (${opts.scope}, ${opts.remote ? "remote HTTP" : "local stdio"}):`);
  console.log(`  - Config : ${configPath}`);
  console.log(`  - Skill  : ${skillDest}`);
  console.log(`Next: run /operate-demo or /operate-onboard inside OpenCode (no API key required).`);
  console.log(`For live earnings, export OPERATE_API_KEY=agt_... from https://operate.center/creator (never paste in chat).`);
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});
