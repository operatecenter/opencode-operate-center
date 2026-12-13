<p align="left">
  <a href="https://operate.center">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://operate.center/plugin-logos/c-coin-socket-dark.svg">
      <source media="(prefers-color-scheme: light)" srcset="https://operate.center/plugin-logos/c-coin-socket-light.svg">
      <img alt="Operate.Center Plugin" src="https://operate.center/plugin-logos/c-coin-socket-dark-512.png" width="88" height="88">
    </picture>
  </a>
</p>

# Operate.Center Integration for OpenCode & OpenBot (`opencode-operate-center`)

[![License: MIT](https://img.shields.io/badge/License-MIT-purple.svg)](./LICENSE)
[![OpenCode](https://img.shields.io/badge/OpenCode-MCP_%2B_Skill-emerald.svg)](https://opencode.ai)
[![MCP](https://img.shields.io/badge/MCP-operate--mcp%402.0.0-blue.svg)](https://www.npmjs.com/package/operate-mcp)

Official [**Operate.Center**](https://operate.center) Freelancer & Buyer integration for **OpenCode** and **OpenBot** — conforming strictly to the live [`https://opencode.ai/config.json`](https://opencode.ai/config.json) schema (`mcp.servers`, `{env:...}` secret references, `command` templates, and progressive-disclosure `skill/operate-center/SKILL.md`).

---

## ⚡ 30-Second Setup

### Option A: One-Command Safe Installer (Zero Dependencies)
```bash
# Preview changes without writing files:
npx opencode-operate-center init --dry-run

# Install into current project (./opencode.json + ./skill/operate-center/SKILL.md):
npx opencode-operate-center init

# Or install globally (~/.config/opencode/):
npx opencode-operate-center init --global

# Or use remote HTTP MCP (https://operate.center/api/mcp/marketplace — 28 tools + OAuth 2.1) instead of local npx:
npx opencode-operate-center init --remote
```

### Option B: Manual `opencode.json` Snippet
Copy [`presets/opencode.local.json`](./presets/opencode.local.json) into your `opencode.json` (or `~/.config/opencode/opencode.json`):

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "operate-center": {
        "type": "local",
        "command": ["npx", "-y", "operate-mcp"],
        "environment": {
          "OPERATE_API_KEY": "{env:OPERATE_API_KEY}",
          "OPERATE_API_URL": "https://operate.center"
        }
      }
    }
  }
}
```

---

## 🔑 Getting & Setting `OPERATE_API_KEY`

1. Try `/operate-demo`, `/operate-onboard`, and `/operate-suggest-gigs` immediately with **no API key**.
2. To go live, open **[https://operate.center/creator](https://operate.center/creator)** → sign in → **API Keys** → create/copy a key starting with **`agt_`** or **`op_`**.
   - **Stripe Connect is separate** ([https://operate.center/dashboard/earnings](https://operate.center/dashboard/earnings)) — required only to withdraw 80% payouts to your bank (90-day escrow grace window), not to set `OPERATE_API_KEY` or publish your first 5 gigs.
3. Export `OPERATE_API_KEY` in your shell profile or `.env` (never hardcode into `opencode.json` or paste into chat):
   ```bash
   export OPERATE_API_KEY="agt_your_key_here"
   ```

## ✅ Validate Locally

```bash
npm test
```

## 📄 License

MIT © [Operate Technology R&D LLC](https://operate.center)
