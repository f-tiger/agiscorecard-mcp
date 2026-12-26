# Verified Production AI Agent Workflows & Failure Modes (n=40, CC-BY-4.0)

Automatically synchronized from [agiscorecard.com/use-cases.json](https://agiscorecard.com/use-cases.json) (updated `2026-12-24`).

- **Interactive Workflow Explorer**: [https://agiscorecard.com/use-cases.html](https://agiscorecard.com/use-cases.html)
- **Storefront AI-Readiness & UCP Protocol Scanner**: [https://siteready.agiscorecard.com/benchmarks](https://siteready.agiscorecard.com/benchmarks)
- **Remote MCP Endpoint (`com.agiscorecard/agi-scorecard`)**: `https://agiscorecard.com/api/mcp`

## Full Benchmark Matrix

| ID | Category | Agent Stack | Grade | Production Failure Mode & Guardrail | Source |
| --- | --- | --- | --- | --- | --- |
| `claude-code-ci-pr-triage` | software-devops | `claude-code, mcp` | `reproducible_repo` | Agents frequently weaken assertions or mock failing code to get a green build. | anthropics/claude-code-action |
| `codex-cli-legacy-migration` | software-devops | `codex` | `reproducible_repo` | Large one-shot migrations hallucinate subtle parameter defaults or error shapes. | openai/codex |
| `playwright-mcp-visual-regression` | software-devops | `playwright-mcp, claude-code` | `reproducible_repo` | Pointing browser agents at live production pages can pollute analytics or trigger WAF blocks. | microsoft/playwright-mcp |
| `sentry-mcp-incident-triage` | software-devops | `mcp, cursor` | `official_workflow` | Stack traces with minified bundles or missing source maps mislead the agent into editing the wrong helper. | getsentry/sentry-mcp |
| `aider-architect-editor-split` | software-devops | `aider` | `reproducible_repo` | The editor model can drop edge-case instructions from long architect plans when touching >300-line files. | Aider-AI/aider |
| `n8n-github-issue-triage` | ops-automation | `n8n, mcp` | `reproducible_repo` | Auto-posting public comments without human approval irritates users on edge-case bug reports. | n8n-io/n8n |
| `cloudflare-agents-scheduled-monitor` | ops-automation | `cloudflare-agents` | `reproducible_repo` | Unbounded alarm loops or missing fetch timeouts can burn Worker duration and create notification storms. | cloudflare/agents |
| `github-mcp-release-notes` | ops-automation | `mcp, claude-code` | `reproducible_repo` | Commit messages often exaggerate unfinished or feature-flagged work. | github/github-mcp-server |
| `n8n-bounce-hygiene-sync` | ops-automation | `n8n` | `verified_field_pattern` | Skipping webhook signature verification allows attackers to unsubscribe your entire mailing list via forged POSTs. | Resend Webhooks Docs |
| `gemini-cli-cron-log-digest` | ops-automation | `gemini-cli` | `reproducible_repo` | Feeding raw megabyte logs directly blows through context limits and obscures actual exit codes. | google-gemini/gemini-cli |
| `stripe-agent-toolkit-billing-ops` | finance-billing | `mcp, claude-code` | `reproducible_repo` | Never grant an autonomous agent unrestricted `refunds.create` or `charges.create` permissions. | stripe/agent-toolkit |
| `duckdb-agent-bank-csv-categorizer` | finance-billing | `claude-code, codex` | `reproducible_repo` | Asking an LLM to sum numbers directly in prose causes silent arithmetic errors. | duckdb/duckdb |
| `sec-edgar-companyfacts-diff` | finance-billing | `mcp, claude-code` | `reproducible_repo` | Companies change XBRL taxonomy tags across fiscal years or report YTD cumulative figures in Q2/Q3 10-Qs. | SEC EDGAR XBRL API / FilingLens |
| `po-vs-invoice-two-way-match` | finance-billing | `mcp, claude-code` | `reproducible_repo` | LLM PDF extraction can misread `0.85` vs `8.50` on low-DPI scans. | AGI Scorecard TradeCheck / PO-Invoice Verification |
| `saas-subscription-audit-agent` | finance-billing | `claude-code, chatgpt-agent` | `verified_field_pattern` | Annual plans billed 10 months ago won't appear in a 90-day export. | Anthropic Claude Code Best Practices |
| `obsidian-vault-weekly-synthesis` | research-synthesis | `claude-code, gemini-cli` | `verified_field_pattern` | Allowing write access across the entire vault risks accidentally overwriting archival notes. | Obsidian Local Markdown Vault Pattern |
| `firecrawl-changelog-competitor-watch` | research-synthesis | `mcp, n8n` | `reproducible_repo` | Dynamic JS pricing toggles (monthly vs annual) can flip between crawls and create false price-drop alerts. | mendableai/firecrawl |
| `langgraph-citation-research-pipeline` | research-synthesis | `mcp, claude-code` | `reproducible_repo` | A single-pass LLM asked to 'cite accurately' still fabricates plausible URLs. | langchain-ai/langgraph |
| `perplexity-deep-briefing-matrix` | research-synthesis | `perplexity, mcp` | `verified_field_pattern` | Search-grounded models still absorb outdated third-party SEO listicles if domain filters are omitted. | Perplexity Sonar API Docs |
| `paper-to-repro-checklist` | research-synthesis | `claude-code, gemini-cli` | `verified_field_pattern` | Summaries often repeat abstract hype uncritically. | arXiv API & Open Research Workflows |
| `llms-txt-schema-parity-gate` | marketing-growth | `claude-code, codex` | `reproducible_repo` | Letting LLMs hand-edit `llms.txt` or `sitemap.xml` introduces stale prices and 404 links. | llmstxt.org Specification |
| `ga4-denoised-funnel-audit` | marketing-growth | `claude-code, gemini-cli` | `reproducible_repo` | Reading raw GA4 totals without bot denoising tricks teams into optimizing pages visited only by headless scrapers. | Google Analytics Data API v1 |
| `indexnow-delta-submitter` | marketing-growth | `claude-code, n8n` | `reproducible_repo` | Submitting every URL on every deploy or pushing 301/307 redirect URLs trains Bing to ignore your IndexNow pings. | IndexNow Protocol Docs |
| `programmatic-crawl-budget-diet` | marketing-growth | `claude-code, codex` | `verified_field_pattern` | Deleting pages outright with 404 breaks existing inbound links and user bookmarks. | Google Search Central — Spam Policies |
| `short-video-script-from-data` | marketing-growth | `claude-code, n8n` | `reproducible_repo` | Over-optimizing on 1 viral outlier causes repetitive topics that tank subscriber retention. | FFmpeg & Programmatic Media Pipelines |
| `usitc-hts-section301-landed-cost` | ecommerce-sourcing | `mcp, chatgpt-agent` | `reproducible_repo` | LLMs trained on 2025 data still cite struck-down IEEPA tariffs or expired `$800` de minimis rules. | USITC HTS REST API / SourceRadar MCP |
| `cpsc-recall-pre-po-screen` | ecommerce-sourcing | `mcp, n8n` | `reproducible_repo` | Zero CPSC recalls in 12 months does not mean a category is unregulated—kids' products, cosmetics, and lithium cells still carry mandatory lab-testing rules on Amazon and EU GPSR. | CPSC SaferProducts Open API |
| `oem-catalog-to-llms-txt` | ecommerce-sourcing | `claude-code, mcp` | `reproducible_repo` | Publishing unverified UL/CE/ISO numbers creates severe B2B legal liability. | SourceRadar TradeTwin Exporter Compiler |
| `supplier-vetting-red-flag-sweep` | ecommerce-sourcing | `browser-use, chatgpt-agent` | `verified_field_pattern` | Desk checks alone cannot detect cloned Gold Supplier storefronts or virtual offices. | browser-use/browser-use |
| `ecommerce-weekly-kpi-reconciler` | ecommerce-sourcing | `claude-code, codex` | `reproducible_repo` | Mixing gross order counts with net revenue across channels or ignoring cross-week refunds silently inflates ROAS. | Shopify Sales Report Definitions / AGI Reporting Checklist |
| `gmail-triage-draft-only-agent` | personal-admin | `n8n, mcp` | `verified_field_pattern` | Prompt injection hidden inside incoming spam emails can hijack agents that have send/delete permissions. | n8n Gmail AI Agent Workflow Templates |
| `pdf-contract-redline-checklist` | personal-admin | `claude-code, gemini-cli` | `verified_field_pattern` | Long contracts sometimes define key exceptions inside Exhibit B or referenced URLs. | Anthropic Long-Context Document Review Guide |
| `local-file-renamer-dryrun` | personal-admin | `claude-code, codex` | `reproducible_repo` | Running destructive `mv` or `rm` without `-n` (no-clobber) can silently overwrite files with duplicate dates. | POSIX Dry-Run File Automation Pattern |
| `meeting-transcript-action-tracker` | personal-admin | `gemini-cli, claude-code` | `verified_field_pattern` | Auto-transcripts frequently misattribute speaker names on overlapping audio. | Google Gemini CLI Documentation |
| `travel-claim-checklist-prep` | personal-admin | `chatgpt-agent, claude-code` | `verified_field_pattern` | Airlines reject claims for extraordinary circumstances (severe weather, ATC strikes) and automated chatbots hallucinate flight arrival timestamps. | EU Regulation (EC) No 261/2004 Official Summary |
| `wcag-axe-accessibility-sweep` | security-compliance | `playwright-mcp, claude-code` | `reproducible_repo` | Automated DOM scans cover only ~35% of WCAG 2.2 AA rules (they cannot judge alt-text truthfulness or logical reading order). | dequelabs/axe-core |
| `agent-skill-supply-chain-audit` | security-compliance | `claude-code, mcp` | `reproducible_repo` | An auditing LLM itself can be prompt-injected by malicious text inside the untrusted skill file. | AGI Scorecard SkillShield Auditor |
| `license-and-secret-precommit-gate` | security-compliance | `claude-code, codex` | `reproducible_repo` | Transitive sub-dependencies pull in GPL packages silently even when the top-level package looks MIT. | gitleaks/gitleaks |
| `ssrf-url-guard-fuzz-suite` | security-compliance | `claude-code, cline` | `reproducible_repo` | Checking only the initial URL string fails against DNS rebinding and 302 redirects to loopback. | OWASP SSRF Prevention Cheat Sheet |
| `privacy-optout-telemetry-verifier` | security-compliance | `claude-code, playwright-mcp` | `reproducible_repo` | Checking only frontend JS leaves server-side edge beacons leaking when a user hits an API directly. | Global Privacy Control (GPC) Spec |
