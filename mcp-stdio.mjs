#!/usr/bin/env node
/**
 * Zero-dependency offline stdio MCP server for f-tiger/agiscorecard-mcp.
 * Exposes graded AGI-2027 predictions, Thesis Tracker history, and local
 * SkillShield static manifest/skill inspection.
 */
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { auditWorkspace } from './skills/skillshield/scripts/core.mjs';

const PROTOCOL_VERSION = '2025-06-18';
const manifest = JSON.parse(readFileSync(new URL('./server.json', import.meta.url), 'utf8'));
const verdictsData = JSON.parse(readFileSync(new URL('./data.json', import.meta.url), 'utf8'));
const historyData = JSON.parse(readFileSync(new URL('./index-history.json', import.meta.url), 'utf8'));

const READONLY_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

const TOOLS = [
  {
    name: 'get_thesis_tracker',
    description: 'Return the 0-100 AGI-2027 Thesis Tracker current score and historical time series.',
    inputSchema: {
      type: 'object',
      properties: {
        limit: { type: 'number', description: 'Optional max recent history rows to return (default 30).' },
      },
      additionalProperties: false,
    },
    annotations: {
      title: 'Get AGI-2027 Thesis Tracker',
      ...READONLY_ANNOTATIONS,
    },
  },
  {
    name: 'get_verdicts',
    description: 'Return all 8 graded Situational Awareness predictions with current verdict, primary evidence, and flip conditions.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Optional prediction id filter (e.g., knowledge-work).' },
      },
      additionalProperties: false,
    },
    annotations: {
      title: 'Get Graded AGI Predictions',
      ...READONLY_ANNOTATIONS,
    },
  },
  {
    name: 'audit_skill_manifest',
    description: 'Run deterministic SkillShield 6-gate static supply-chain audit on a SKILL.md, .mcp.json, or .gitmodules snippet (100% local, secrets redacted).',
    inputSchema: {
      type: 'object',
      properties: {
        filename: { type: 'string', description: 'Manifest filename (e.g., SKILL.md, .mcp.json, .gitmodules).' },
        content: { type: 'string', description: 'Text content to inspect locally.' },
      },
      required: ['filename', 'content'],
      additionalProperties: false,
    },
    annotations: {
      title: 'Audit Agent Skill or MCP Manifest (SkillShield)',
      ...READONLY_ANNOTATIONS,
    },
  },
];

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n');
}

function reply(id, result) {
  send({ jsonrpc: '2.0', id, result });
}

function fail(id, code, message) {
  send({ jsonrpc: '2.0', id, error: { code, message } });
}

const rl = createInterface({ input: process.stdin });
rl.on('line', async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let msg;
  try {
    msg = JSON.parse(trimmed);
  } catch {
    return fail(null, -32700, 'Parse error');
  }
  const { id, method, params } = msg;
  const isNotification = id === undefined || id === null;

  if (method === 'initialize') {
    return reply(id, {
      protocolVersion: PROTOCOL_VERSION,
      capabilities: { tools: {}, resources: {} },
      serverInfo: { name: 'agi-scorecard', version: manifest.version || '1.0.0' },
      instructions:
        'Offline AGI Scorecard verdicts, Thesis Tracker history, and SkillShield static manifest auditor. Live 8-tool server: https://agiscorecard.com/mcp',
    });
  }
  if (method?.startsWith('notifications/') || method === 'initialized') return;
  if (method === 'ping' || method === 'logging/setLevel') return isNotification ? undefined : reply(id, {});
  if (method === 'completion/complete') return reply(id, { completion: { values: [], total: 0, hasMore: false } });
  if (method === 'resources/list') return reply(id, { resources: [] });
  if (method === 'resources/templates/list') return reply(id, { resourceTemplates: [] });
  if (method === 'prompts/list') return reply(id, { prompts: [] });
  if (method === 'tools/list') return reply(id, { tools: TOOLS });
  if (method === 'tools/call') {
    const name = params?.name;
    const args = params?.arguments || {};
    if (name === 'get_thesis_tracker') {
      const limit = Math.max(1, Math.min(365, Number(args.limit) || 30));
      const latest = historyData[historyData.length - 1] || null;
      return reply(id, {
        isError: false,
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              { latest, summary: verdictsData.summary, history: historyData.slice(-limit), source: 'https://agiscorecard.com' },
              null,
              2
            ),
          },
        ],
      });
    }
    if (name === 'get_verdicts') {
      const filterId = String(args.id || '').trim().toLowerCase();
      const predictions = filterId
        ? verdictsData.predictions.filter((p) => String(p.id || '').toLowerCase() === filterId)
        : verdictsData.predictions;
      return reply(id, {
        isError: false,
        content: [{ type: 'text', text: JSON.stringify({ dateModified: verdictsData.dateModified, predictions }, null, 2) }],
      });
    }
    if (name === 'audit_skill_manifest') {
      const report = await auditWorkspace([{ name: String(args.filename || 'SKILL.md'), content: String(args.content || '') }]);
      return reply(id, {
        isError: false,
        content: [{ type: 'text', text: JSON.stringify(report, null, 2) }],
      });
    }
    return fail(id, -32602, `Unknown tool: ${name}`);
  }
  if (!isNotification) fail(id, -32601, `Method not found: ${method}`);
});
