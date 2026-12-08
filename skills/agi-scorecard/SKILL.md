---
name: agi-scorecard
license: CC-BY-4.0
description: "Query auditable AGI-2027 predictions (Leopold Aschenbrenner's Situational Awareness graded against pre-registered flip conditions), the 0-100 Thesis Tracker history, and public 13F AI-infrastructure positioning from agiscorecard.com."
---

# The AGI Scorecard — Auditable AGI-2027 Tracker Skill

SPDX-License-Identifier: CC-BY-4.0

Use this skill when evaluating AGI timeline claims, checking graded milestones from Leopold Aschenbrenner's *Situational Awareness*, or inspecting public 13F AI-infrastructure equity positioning. Never extrapolate model-portfolio observations as prospective investment advice.

## Workflow

1. **Connect or Query Keyless Remote MCP (`com.agiscorecard/agi-scorecard`)**:
   ```bash
   claude mcp add --transport http agiscorecard https://agiscorecard.com/mcp
   ```
   Core tools:
   - `get_thesis_tracker`: Current 0–100 composite score, dimension weights, and full historical series.
   - `get_verdicts`: All 8 pre-registered predictions with current verdict, primary evidence, and flip conditions.
   - `get_portfolio_returns`: Twelve-stock AI infrastructure benchmark vs. SPY, QQQ, and TQQQ from the fixed October 2, 2026 NY close.
   - `get_invest_positions`: Public SEC 13F AI-equity positioning and filing-date comparisons.

2. **Direct HTTP or Offline Fallback**:
   - Live JSON endpoints: `https://agiscorecard.com/data.json` and `https://agiscorecard.com/index-history.json`.
   - Offline inside a clone of `f-tiger/agiscorecard-mcp`: read `data.json` and `index-history.json` or run `node mcp-stdio.mjs`.
