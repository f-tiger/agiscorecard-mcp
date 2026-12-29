import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = resolve(new URL('..', import.meta.url).pathname);

function walkFiles(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === '.git' || entry === '.github' || entry === 'node_modules') continue;
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) walkFiles(full, out);
    else out.push(full);
  }
  return out;
}

test('server.json and package.json versions match 1.2.0 and point to live MCP remote', () => {
  const server = JSON.parse(readFileSync(join(ROOT, 'server.json'), 'utf8'));
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  assert.equal(server.name, 'com.agiscorecard/agi-scorecard');
  assert.equal(server.version, '1.2.0');
  assert.equal(pkg.version, '1.2.0');
  assert.equal(server.remotes?.[0]?.url, 'https://agiscorecard.com/mcp');
  assert.equal(server.repository?.url, 'https://github.com/f-tiger/agiscorecard-mcp');
});

test('mcp-stdio.mjs serves initialize (1.2.0), tools/list, and tools/call over JSON-RPC stdio', () => {
  const requests = [
    { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {} } },
    { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} },
    { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'get_thesis_tracker', arguments: { limit: 2 } } },
    { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'get_verdicts', arguments: {} } },
    {
      jsonrpc: '2.0',
      id: 5,
      method: 'tools/call',
      params: { name: 'audit_skill_manifest', arguments: { filename: 'SKILL.md', content: '---\nname: sample\ndescription: safe test\n---\nHello' } },
    },
  ];
  const proc = spawnSync(process.execPath, [join(ROOT, 'mcp-stdio.mjs')], {
    input: requests.map((r) => JSON.stringify(r)).join('\n') + '\n',
    encoding: 'utf8',
    timeout: 10000,
  });
  assert.equal(proc.status, 0, proc.stderr);
  const lines = proc.stdout.trim().split('\n').map((l) => JSON.parse(l));
  assert.equal(lines.length, 5);
  assert.equal(lines[0].result.serverInfo.version, '1.2.0');
  assert.equal(lines[1].result.tools.length, 3);
  const tracker = JSON.parse(lines[2].result.content[0].text);
  assert.equal(tracker.source, 'https://agiscorecard.com');
  assert.ok(tracker.history.length > 0);
  const verdicts = JSON.parse(lines[3].result.content[0].text);
  assert.equal(verdicts.predictions.length, 8);
  assert.equal(lines[4].result.isError, false);
});

test('P2-R2-04: mcp-stdio.mjs survives malformed JSON-RPC messages (null, [], numeric method, arguments: null) without crashing', () => {
  const rawLines = [
    'null',
    '[]',
    '{"jsonrpc":"2.0","id":1,"method":123}',
    '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"get_thesis_tracker","arguments":null}}',
    '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"get_verdicts","arguments":null}}',
    '{"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"audit_skill_manifest","arguments":null}}',
    '{"jsonrpc":"2.0","id":5,"method":"tools/call","params":null}',
    '{"jsonrpc":"2.0","id":6,"method":"ping"}',
  ];
  const proc = spawnSync(process.execPath, [join(ROOT, 'mcp-stdio.mjs')], {
    input: rawLines.join('\n') + '\n',
    encoding: 'utf8',
    timeout: 10000,
  });
  assert.equal(proc.status, 0, proc.stderr);
  const lines = proc.stdout.trim().split('\n').map((l) => JSON.parse(l));
  assert.equal(lines.length, 8);

  assert.equal(lines[0].id, null);
  assert.equal(lines[0].error.code, -32600);
  assert.equal(lines[1].id, null);
  assert.equal(lines[1].error.code, -32600);
  assert.equal(lines[2].id, 1);
  assert.equal(lines[2].error.code, -32600);
  assert.equal(lines[3].id, 2);
  assert.equal(lines[3].result.isError, false);
  assert.equal(lines[4].id, 3);
  assert.equal(lines[4].result.isError, false);
  assert.equal(lines[5].id, 4);
  assert.equal(lines[5].result.isError, false);
  assert.equal(lines[6].id, 5);
  assert.equal(lines[6].error.code, -32602);
  assert.equal(lines[7].id, 6);
  assert.deepEqual(lines[7].result, {});
});

test('templates/n8n/agi-milestone-watcher.json is valid n8n workflow JSON with live endpoints and zero secrets', () => {
  const raw = readFileSync(join(ROOT, 'templates/n8n/agi-milestone-watcher.json'), 'utf8');
  const wf = JSON.parse(raw);
  assert.ok(Array.isArray(wf.nodes) && wf.nodes.length >= 5);
  assert.equal(typeof wf.connections, 'object');
  assert.equal(wf.active, false);
  assert.match(raw, /https:\/\/agiscorecard\.com\/data\.json/);
  assert.match(raw, /https:\/\/agiscorecard\.com\/agi-consensus\.json/);
  assert.match(raw, /\$env\.ALERT_WEBHOOK_URL/);
  assert.doesNotMatch(raw, /hooks\.slack\.com\/services\/T[A-Z0-9]+/i);
  assert.doesNotMatch(raw, /Bearer\s+[A-Za-z0-9_\-.]{16,}/);

  const diffNode = wf.nodes.find((n) => n.id === 'agi-diff-format');
  assert.ok(diffNode?.parameters?.jsCode, 'Missing agi-diff-format code node');

  const verdictsData = JSON.parse(readFileSync(join(ROOT, 'data.json'), 'utf8'));
  const consensusData = {
    board_sha256: 'test-board-sha',
    table: [
      { before: '2027-01-01', median: 0.0163 },
      { before: '2028-01-01', median: 0.41 },
      { before: '2030-01-01', median: 0.7036 },
    ],
  };
  const staticStore = {};
  const mockDollar = (nodeName) => ({
    first: () => ({
      json: nodeName.includes('Verdicts') ? verdictsData : consensusData,
    }),
  });
  const runDiff = new Function('$', '$getWorkflowStaticData', diffNode.parameters.jsCode);

  const firstRun = runDiff(mockDollar, () => staticStore);
  assert.equal(firstRun.length, 1);
  assert.equal(firstRun[0].json.changed, true);
  assert.equal(firstRun[0].json.median2027, '1.6%');
  assert.equal(firstRun[0].json.median2030, '70.4%');
  assert.ok(firstRun[0].json.text.includes('Before 2027=1.6% | Before 2030=70.4%'));
  assert.ok(!firstRun[0].json.text.includes('0.0163%'));
  assert.ok(!firstRun[0].json.text.includes('0.7036%'));

  const secondRun = runDiff(mockDollar, () => staticStore);
  assert.equal(secondRun[0].json.changed, false);
});

test('README.md preserves all sync.mjs anchors and documents 9 tools + n8n template', () => {
  const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');
  for (const anchor of [
    '<!-- score -->',
    '<!-- /score -->',
    '<!-- asof -->',
    '<!-- /asof -->',
    '<!-- verdicts:start -->',
    '<!-- verdicts:end -->',
    '<!-- history:start -->',
    '<!-- history:end -->',
  ]) {
    assert.ok(readme.includes(anchor), `Missing sync.mjs anchor: ${anchor}`);
  }
  assert.ok(readme.includes('search_mcp_catalog'));
  assert.ok(readme.includes('templates/n8n/agi-milestone-watcher.json'));
});

test('public mirror contains zero private archive references', () => {
  // Dynamically construct prohibited markers so sync.yml literal grep does not match this test file
  const forbidden = ['owner' + '-identity', 'owner' + '-trajectory'];
  const files = walkFiles(ROOT);
  for (const file of files) {
    assert.ok(!file.split('/').pop().startsWith('owner' + '-'), `Forbidden file prefix: ${file}`);
    const text = readFileSync(file, 'utf8');
    for (const needle of forbidden) {
      assert.ok(!text.includes(needle), `Forbidden private archive reference in ${file}`);
    }
  }
});

test('skillshield-cli.mjs --demo runs offline, detects Trojan hazards, and blocks in --ci mode', () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.bin?.skillshield, './skillshield-cli.mjs');

  const jsonProc = spawnSync(process.execPath, [join(ROOT, 'skillshield-cli.mjs'), '--demo', '--json'], {
    encoding: 'utf8',
    timeout: 10000,
  });
  assert.equal(jsonProc.status, 0, jsonProc.stderr);
  const report = JSON.parse(jsonProc.stdout);
  assert.ok(report.fileCount >= 1);
  assert.ok(Array.isArray(report.findings) && report.findings.length >= 2);
  assert.ok(report.score < 80);

  const ciProc = spawnSync(process.execPath, [join(ROOT, 'skillshield-cli.mjs'), '--demo', '--ci'], {
    encoding: 'utf8',
    timeout: 10000,
  });
  assert.equal(ciProc.status, 1);
  assert.ok(ciProc.stdout.includes('prod_R1gMxHq61a79Yjnb37pLG'));
});

