#!/usr/bin/env node
// Pulls the live 40-case AI Agent Production Workflow & Failure Mode Benchmark
// from agiscorecard.com/use-cases.json and writes WORKFLOW_BENCHMARK.md (CC-BY-4.0).
import { writeFileSync } from 'node:fs';

const url = 'https://agiscorecard.com/use-cases.json';
const res = await fetch(url, {
  headers: {
    'user-agent': 'FleetAnalyticsProbe/1.0 (+https://github.com/f-tiger/agiscorecard-mcp)',
    accept: 'application/json',
  },
});
if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
const doc = await res.json();
const cases = Array.isArray(doc.cases) ? doc.cases : [];
if (cases.length < 8) throw new Error(`Expected >=8 cases, got ${cases.length}`);

const esc = (s) => String(s ?? '').replace(/\|/g, '/').replace(/\r?\n/g, ' ').trim();
const rows = [
  '| ID | Category | Agent Stack | Grade | Production Failure Mode & Guardrail | Source |',
  '| --- | --- | --- | --- | --- | --- |',
];
for (const c of cases) {
  const en = c.en || {};
  const agents = Array.isArray(c.agents) ? c.agents.join(', ') : '';
  const fail = esc(String(en.failure_mode || '').split(/\.\s+/)[0]).replace(/\.$/, '');
  rows.push(
    `| \`${esc(c.id)}\` | ${esc(c.category)} | \`${esc(agents)}\` | \`${esc(c.evidence_grade)}\` | ${fail}. | ${esc(c.source_name)} |`
  );
}

const md = `# Verified Production AI Agent Workflows & Failure Modes (n=${cases.length}, CC-BY-4.0)

Automatically synchronized from [agiscorecard.com/use-cases.json](https://agiscorecard.com/use-cases.json) (updated \`${esc(doc.updated || '')}\`).

- **Interactive Workflow Explorer**: [https://agiscorecard.com/use-cases.html](https://agiscorecard.com/use-cases.html)
- **Storefront AI-Readiness & UCP Protocol Scanner**: [https://siteready.agiscorecard.com/benchmarks](https://siteready.agiscorecard.com/benchmarks)
- **Remote MCP Endpoint (\`com.agiscorecard/agi-scorecard\`)**: \`https://agiscorecard.com/api/mcp\`

## Full Benchmark Matrix

${rows.join('\n')}
`;

writeFileSync('WORKFLOW_BENCHMARK.md', md);
console.log(`synced WORKFLOW_BENCHMARK.md (${cases.length} workflows)`);
