---
name: skillshield-mcp-security
description: Static AST and supply-chain security auditor for Agent SKILL.md files, Model Context Protocol (MCP) server manifests, Cursor rules, and OpenClaw configs. Detects secret exfiltration (.env, ~/.ssh, ~/.aws), remote pipe-to-shell payloads, and stealth prompt injection, and generates OWASP AI-BOM compliance inventories.
---

# SkillShield MCP & Agent Skill Security Auditor (`skillshield-mcp-security`)

Audit any `SKILL.md`, `.cursorrules`, OpenClaw config, or `mcp.json` server manifest offline before running untrusted agent tools.

## 1. Local CLI & GitHub Pull Request CI Usage

Run offline with zero file uploads:

```bash
npx github:f-tiger/agiscorecard-mcp .
```

Or enforce automatically on every GitHub Pull Request:

```yaml
- uses: f-tiger/agiscorecard-mcp@v1
```

## 2. Web Sandbox & Signed OWASP AI-BOM Pack

- Test suspicious `SKILL.md` snippets or public domains directly in your browser and download signed OWASP AI-BOM security packs (`$9.90`) at `https://agiscorecard.com/skillshield`.
