#!/usr/bin/env node
/**
 * SkillShield 1-Command Offline Agent-Skill & MCP Supply-Chain Scanner CLI
 *
 * Zero dependencies. Zero network upload. Secrets are redacted locally before output.
 * Usage:
 *   npx -y --package=github:f-tiger/agiscorecard-mcp skillshield [dir] [--home] [--ci] [--json] [--demo]
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join, relative, resolve } from 'node:path';
import {
  MAX_FILE_BYTES,
  DEMO_FIXTURES,
  auditWorkspace,
} from './skills/skillshield/scripts/core.mjs';

const CREEM_SINGLE_990 = 'https://www.creem.io/product/prod_R1gMxHq61a79Yjnb37pLG';
const CREEM_TEAM_2900 = 'https://www.creem.io/product/prod_RemWqnAxAtS7fAUfwi6W4';
const WORKBENCH_URL = 'https://agiscorecard.com/skillshield';

const IGNORED_DIRS = new Set([
  '.git',
  'node_modules',
  '.next',
  'dist',
  'build',
  '.open-next',
  '__pycache__',
  '.venv',
  'venv',
  'target',
  'vendor',
]);

const EXACT_TARGET_FILES = new Set([
  'skill.md',
  'claude.md',
  'agents.md',
  '.mcp.json',
  'mcp.json',
  '.cursorrules',
  '.windsurfrules',
  '.clinerules',
  '.gitmodules',
  'skills-lock.json',
  '.skill-lock.json',
  'config.toml',
  'license',
  'license.md',
  'license.txt',
]);

const AGENT_ROOT_DIRS = [
  '.agents',
  '.claude',
  '.cursor',
  '.codex',
  '.gemini',
  '.windsurf',
  '.clinerules',
  'skills',
];

const HOME_AGENT_DIRS = [
  '.claude',
  '.cursor',
  '.codex',
  '.gemini',
  '.openclaw',
  '.config/claude',
];

function isCandidateFile(relPath, insideAgentDir) {
  const norm = relPath.replace(/\\/g, '/').toLowerCase();
  const base = basename(norm);
  if (EXACT_TARGET_FILES.has(base)) return true;
  if (norm.includes('.github/workflows/') && (base.endsWith('.yml') || base.endsWith('.yaml'))) {
    return true;
  }
  if (insideAgentDir && (base.endsWith('.md') || base.endsWith('.json') || base.endsWith('.toml') || base.endsWith('.yaml') || base.endsWith('.yml'))) {
    return true;
  }
  return false;
}

function collectFiles(rootDir, { maxDepth = 5, maxFiles = 50, prefixLabel = '' } = {}) {
  const found = [];
  if (!existsSync(rootDir)) return found;

  function walk(dir, depth, insideAgentDir) {
    if (depth > maxDepth || found.length >= maxFiles) return;
    let entries;
    try {
      entries = readdirSync(dir);
    } catch {
      return;
    }
    for (const entry of entries) {
      if (found.length >= maxFiles) break;
      const full = join(dir, entry);
      let st;
      try {
        st = statSync(full);
      } catch {
        continue;
      }
      if (st.isDirectory()) {
        if (IGNORED_DIRS.has(entry)) continue;
        const nextInside = insideAgentDir || AGENT_ROOT_DIRS.includes(entry.toLowerCase());
        walk(full, depth + 1, nextInside);
      } else if (st.isFile() && st.size > 0 && st.size <= MAX_FILE_BYTES) {
        const rel = relative(rootDir, full).replace(/\\/g, '/');
        if (!isCandidateFile(rel, insideAgentDir)) continue;
        try {
          const content = readFileSync(full, 'utf8');
          found.push({
            name: prefixLabel ? `${prefixLabel}/${rel}` : rel,
            content,
          });
        } catch {
          // skip unreadable file
        }
      }
    }
  }

  walk(rootDir, 0, false);
  return found;
}

function parseArgs(argv) {
  const opts = {
    dir: process.cwd(),
    includeHome: false,
    json: false,
    ci: false,
    demo: false,
    help: false,
    maxFiles: 50,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--home') opts.includeHome = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--ci') opts.ci = true;
    else if (a === '--demo') opts.demo = true;
    else if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--max-files' && argv[i + 1]) {
      opts.maxFiles = Math.max(1, Math.min(200, Number(argv[++i]) || 50));
    } else if (!a.startsWith('-')) {
      opts.dir = resolve(process.cwd(), a);
    }
  }
  return opts;
}

function sevRank(sev) {
  const s = String(sev || '').toLowerCase();
  if (s === 'critical') return 4;
  if (s === 'high') return 3;
  if (s === 'medium') return 2;
  return 1;
}

function formatTerminalReport(report, modeLabel) {
  const lines = [];
  const findings = Array.isArray(report.findings) ? report.findings : [];
  const criticalCount = findings.filter((f) => String(f.severity).toLowerCase() === 'critical').length;
  const highCount = findings.filter((f) => String(f.severity).toLowerCase() === 'high').length;
  const mediumCount = findings.filter((f) => String(f.severity).toLowerCase() === 'medium').length;

  lines.push('');
  lines.push('====================================================================');
  lines.push('  SkillShield Offline Agent-Skill & MCP Supply-Chain Audit (v1.2.0)');
  lines.push('  100% Local Memory · Zero Upload · Plaintext Secrets Redacted');
  lines.push('====================================================================');
  lines.push(`  Target   : ${modeLabel}`);
  lines.push(`  Scanned  : ${report.fileCount} manifest/skill file(s)`);
  lines.push(`  Score    : ${report.score}/100  (Grade ${report.grade} · ${report.riskBand})`);
  lines.push(`  Findings : CRITICAL=${criticalCount}  HIGH=${highCount}  MEDIUM=${mediumCount}  TOTAL=${findings.length}`);
  lines.push('--------------------------------------------------------------------');

  for (const g of report.gates || []) {
    const bar = `${String(g.score).padStart(2, ' ')}/${String(g.max).padEnd(2, ' ')}`;
    lines.push(`  [${bar}] ${g.labelEn}`);
  }

  if (findings.length > 0) {
    lines.push('--------------------------------------------------------------------');
    lines.push('  Top Findings (redacted):');
    const sorted = [...findings].sort((a, b) => sevRank(b.severity) - sevRank(a.severity));
    for (const f of sorted.slice(0, 15)) {
      const sev = String(f.severity || 'info').toUpperCase().padEnd(8, ' ');
      const loc = f.file ? `${f.file}${f.line ? `:${f.line}` : ''}` : 'workspace';
      const title = f.titleEn || f.title || f.id || 'Finding';
      lines.push(`  - [${sev}] ${loc} — ${title}`);
      if (f.evidence) {
        lines.push(`               evidence: ${String(f.evidence).slice(0, 110)}`);
      }
    }
    if (sorted.length > 15) {
      lines.push(`  ... and ${sorted.length - 15} more finding(s) (run with --json for full output).`);
    }
  } else {
    lines.push('--------------------------------------------------------------------');
    lines.push('  PASS: Zero critical/high static manifest hazards detected.');
  }

  lines.push('--------------------------------------------------------------------');
  lines.push('  Scope: Static manifest/instruction check only (not runtime certification or legal advice).');
  lines.push(`  Browser Workbench (Free) : ${WORKBENCH_URL}`);
  lines.push(`  $9.90 Single-Repo AIBOM  : ${CREEM_SINGLE_990}`);
  lines.push(`  $29.00 50-File Team Pass : ${CREEM_TEAM_2900}`);
  lines.push('====================================================================');
  lines.push('');
  return lines.join('\n');
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    process.stdout.write(
      [
        'SkillShield — 1-Command Offline Agent-Skill & MCP Supply-Chain Auditor',
        '',
        'Usage:',
        '  skillshield [dir] [--home] [--ci] [--json] [--demo] [--max-files N]',
        '',
        'Flags:',
        '  --home         Also inspect ~/.claude, ~/.cursor, ~/.codex, ~/.gemini, ~/.openclaw',
        '  --ci           Exit code 1 if any CRITICAL or HIGH findings are detected',
        '  --json         Emit machine-readable JSON report',
        '  --demo         Run built-in synthetic Trojan Bidi + .env exfil demo (zero files touched)',
        '  --max-files N  Cap scanned files (default: 50)',
        '',
      ].join('\n')
    );
    process.exit(0);
  }

  let files = [];
  let modeLabel = opts.dir;

  if (opts.demo) {
    const demo = DEMO_FIXTURES.trojan_skill_leak || Object.values(DEMO_FIXTURES)[0];
    files = demo.files;
    modeLabel = `Synthetic Demo (${demo.labelEn || demo.id})`;
  } else {
    files = collectFiles(opts.dir, { maxFiles: opts.maxFiles });
    if (opts.includeHome) {
      const home = homedir();
      for (const relHome of HOME_AGENT_DIRS) {
        if (files.length >= opts.maxFiles) break;
        const absHome = join(home, relHome);
        if (!existsSync(absHome)) continue;
        const extra = collectFiles(absHome, {
          maxDepth: 3,
          maxFiles: Math.max(1, opts.maxFiles - files.length),
          prefixLabel: `~/${relHome}`,
        });
        files.push(...extra);
      }
      modeLabel = `${opts.dir} + ~/.{claude,cursor,codex,gemini,openclaw}`;
    }
  }

  if (files.length === 0) {
    const emptyMsg = {
      ok: true,
      fileCount: 0,
      score: 100,
      grade: 'A',
      findings: [],
      message: `No Agent Skill (SKILL.md, CLAUDE.md, AGENTS.md) or MCP manifests (.mcp.json, .cursorrules, .gitmodules) found under ${modeLabel}. Try --home or --demo.`,
    };
    if (opts.json) process.stdout.write(JSON.stringify(emptyMsg, null, 2) + '\n');
    else process.stdout.write(emptyMsg.message + '\n');
    process.exit(0);
  }

  const report = await auditWorkspace(files, {
    allowBatch: true,
    targetLabel: modeLabel,
  });

  if (opts.json) {
    process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  } else {
    process.stdout.write(formatTerminalReport(report, modeLabel));
  }

  if (opts.ci) {
    const blocking = (report.findings || []).filter((f) => {
      const s = String(f.severity || '').toLowerCase();
      return s === 'critical' || s === 'high';
    });
    if (blocking.length > 0) process.exit(1);
  }
}

main().catch((err) => {
  console.error('SkillShield CLI error:', err?.message || String(err));
  process.exit(2);
});
