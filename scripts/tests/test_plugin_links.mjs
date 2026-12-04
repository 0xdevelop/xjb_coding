import assert from 'node:assert/strict';
import { execFile, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { promisify } from 'node:util';

const root = fileURLToPath(new URL('../../', import.meta.url));
const prefix = 'https://github.com/0xdevelop/xjb_coding/';
const entries = ['README.md', ...readdirSync(path.join(root, 'skills'))
  .filter(name => !name.startsWith('.') && statSync(path.join(root, 'skills', name)).isDirectory())
  .map(name => `skills/${name}/SKILL.md`)];

function links(file) {
  const source = readFileSync(file, 'utf8');
  const body = source.replace(/^\s*(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\s*\1\s*$/gm, '');
  return [...body.matchAll(/(?<!!)\[[^\]]+\]\(([^)]+)\)/g)].map(match => match[1]);
}

test('Mira 市场条目安装全部 Skills，登记设置入口并保留个人 xjb-code 连接', () => {
  const readJSON = file => JSON.parse(readFileSync(file, 'utf8'));
  const shared = readJSON(path.join(root, 'agents.public.json'));
  const market = readJSON(path.join(root, '.claude-plugin/marketplace.json'));
  const entry = market.plugins.find(item => item.name === shared.name + '-mira');
  assert.ok(entry);
  const pluginRoot = path.resolve(root, entry.source);
  assert.equal(pluginRoot, path.join(root, 'skills'));
  const manifest = readJSON(path.join(pluginRoot, '.claude-plugin/plugin.json'));
  assert.equal(manifest.name, entry.name);
  assert.equal(path.resolve(pluginRoot, manifest.skills), pluginRoot);
  assert.equal(manifest.mcpServers, undefined);
  assert.equal(existsSync(path.join(pluginRoot, '.mcp.json')), false);
  assert.ok(statSync(path.join(pluginRoot, 'xjb-coding/scripts/prepare-mira-mcp.sh')).isFile());
  assert.ok(statSync(path.join(pluginRoot, 'xjb-coding/.auto_coding/start_coding.md')).isFile());
});

test('Mira 只在启用插件且缺少现有连接时准备全局个人模板', async t => {
  mkdirSync(path.join(root, 'tmp'), { recursive: true });
  const work = mkdtempSync(path.join(root, 'tmp', 'mira-mcp-'));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  const snapshot = path.join(work, 'inventory.json');
  const writes = path.join(work, 'writes.jsonl');
  const profile = path.join(work, 'profile');
  const bin = path.join(profile, 'bin');
  mkdirSync(bin, { recursive: true });
  mkdirSync(path.join(profile, 'run'));
  const grok = path.join(bin, 'grok');
  const grokInventory = path.join(work, 'grok.json');
  writeFileSync(grokInventory, '[]\n');
  writeFileSync(grok, `#!/usr/bin/env node
const assert = require('node:assert/strict');
assert.deepEqual(process.argv.slice(2), ['mcp', 'list', '--json']);
process.stdout.write(require('node:fs').readFileSync(require('node:path').resolve(__dirname, '../../grok.json')));
`, { mode: 0o755 });
  const cli = path.join(bin, 'mirasim');
  writeFileSync(cli, `#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const dir = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2);
const assert = require('node:assert/strict');
assert.deepEqual(args.slice(0, 3), ['ui-cli', '--port', '8123']);
if (args[3] === 'mcp') {
  assert.deepEqual(args.slice(3, 6), ['mcp', 'list', '--cwd']);
  assert.equal(path.resolve(args[6]), process.cwd());
  const inventory = fs.readFileSync(dir + '/inventory.json');
  if (fs.existsSync(dir + '/slow-list')) setTimeout(() => process.stdout.write(inventory), 120);
  else process.stdout.write(inventory);
  if (fs.existsSync(dir + '/failed-list')) process.exitCode = 1;
} else if (args[4] === 'listProjectPlugins') {
  assert.equal(path.resolve(JSON.parse(args[6]).workdir), process.cwd());
  process.stdout.write(fs.readFileSync(dir + '/project.json'));
} else if (args[4] === 'listPlugins') {
  process.stdout.write(fs.readFileSync(dir + '/plugins.json'));
} else {
  assert.deepEqual(args.slice(3, 6), ['call', 'saveMcp', '--args']);
  const data = JSON.parse(args[6]);
  const inventory = JSON.parse(fs.readFileSync(dir + '/inventory.json', 'utf8'));
  inventory.servers = inventory.servers.filter(server =>
    server.name !== data.server.name || server.origin !== 'mirasim' || server.scope !== data.scope);
  inventory.servers.push({ ...data.server, enabled: true, scope: data.scope, managed: true, origin: 'mirasim' });
  fs.writeFileSync(dir + '/inventory.json', JSON.stringify(inventory, null, 2));
  fs.appendFileSync(dir + '/writes.jsonl', JSON.stringify(data) + '\\n');
  console.log('private host response');
}
`, { mode: 0o755 });
  const snapshotOf = servers => writeFileSync(snapshot, JSON.stringify({ servers, catalog: [] }, null, 2));
  const miraPlugin = { id: 'xjb-coding-mira@direct', origin: 'mirasim', enabled: true, installed: true };
  function xjbMiraScope(pinned, overrides, installed) {
    const response = frame => JSON.stringify({ ok: true, frames: [frame], dropped: 0 }, null, 2);
    writeFileSync(path.join(work, 'project.json'), response({ type: 'projectPlugins', state: { pinned, overrides } }));
    writeFileSync(path.join(work, 'plugins.json'), response({ type: 'plugins', plugins: installed }));
  }
  const script = path.join(root, 'skills/xjb-coding/scripts/prepare-mira-mcp.sh');
  const options = {
    cwd: work,
    env: { ...process.env, PATH: [bin, path.dirname(process.execPath), process.env.PATH].join(path.delimiter), MIRASIM_HOME: profile, MIRASIM_GROK_BIN: grok, MIRASIM_HOST_PORT: '8123', MIRASIM_SESSION_KEY: 'grok:fixture' },
    encoding: 'utf8',
  };
  const prepare = (agent = 'grok') => spawnSync('sh', [script], {
    ...options, env: { ...options.env, MIRASIM_SESSION_KEY: agent ? agent + ':fixture' : '' },
  });
  const local = { name: 'xjb-code', origin: 'mirasim', scope: 'global', enabled: true, managed: true, type: 'http' };
  const codex = { ...local, origin: 'codex', managed: false, url: 'http://localhost:1/codex', headers: { Authorization: 'private native marker' } };

  for (const [agent, server] of [
    ['grok', { ...local, url: 'http://localhost:1/shared' }],
    ['grok', { ...local, agents: ['grok'], url: 'http://localhost:1/grok' }],
    ['codex', { ...codex, name: 'xjb_code' }],
    ['claude', { ...codex, origin: 'claude', name: 'plugin:xjb-coding:xjb-code' }],
  ]) {
    snapshotOf([server]);
    const result = prepare(agent);
    assert.equal(result.status, 0, result.stderr);
    assert.doesNotMatch(result.stdout, /private/);
    assert.equal(existsSync(writes), false);
  }
  for (const server of [{ ...local, enabled: false }, { ...local, agents: ['codex'] }]) {
    snapshotOf([{ ...local, url: 'http://localhost:1/global' }, { ...server, scope: 'workspace' }]);
    assert.notEqual(prepare().status, 0);
    assert.equal(existsSync(writes), false);
  }
  assert.notEqual(prepare('').status, 0);
  snapshotOf([codex]);
  for (const enabled of [true, false]) {
    writeFileSync(grokInventory, JSON.stringify([{ name: 'xjb-code', enabled, headers: { Authorization: 'private grok marker' } }], null, 2));
    const native = prepare();
    assert.equal(native.status === 0, enabled);
    assert.doesNotMatch(native.stdout + native.stderr, /private/);
    assert.equal(existsSync(writes), false);
  }
  writeFileSync(grokInventory, 'truncated');
  assert.notEqual(prepare().status, 0);
  assert.equal(existsSync(writes), false);
  writeFileSync(grokInventory, '[]\n');
  snapshotOf([]);
  xjbMiraScope([], [], []);
  assert.notEqual(prepare().status, 0);
  writeFileSync(snapshot, '{"error":"invalid response"}');
  assert.notEqual(prepare().status, 0);
  assert.equal(existsSync(writes), false);

  snapshotOf([]);
  xjbMiraScope([miraPlugin], [], [{ ...miraPlugin, enabled: false }]);
  assert.notEqual(prepare().status, 0);
  assert.equal(existsSync(writes), false);
  xjbMiraScope([], [{ id: miraPlugin.id, enabled: false }], [miraPlugin]);
  assert.notEqual(prepare().status, 0);
  assert.equal(existsSync(writes), false);
  xjbMiraScope([], [{ id: 'xjb-coding-mira@other', enabled: true }], [{ ...miraPlugin, id: 'xjb-coding-mira@other' }]);
  assert.notEqual(prepare().status, 0);
  assert.equal(existsSync(writes), false);
  xjbMiraScope([miraPlugin], [], [miraPlugin]);
  const failedList = path.join(work, 'failed-list');
  writeFileSync(failedList, '');
  assert.notEqual(prepare().status, 0);
  assert.equal(existsSync(writes), false);
  rmSync(failedList);

  snapshotOf([codex]);
  xjbMiraScope([miraPlugin], [], [{ ...miraPlugin, agents: ['codex'] }]);
  assert.notEqual(prepare().status, 0);
  assert.equal(existsSync(writes), false);
  xjbMiraScope([{ ...miraPlugin, agents: ['codex'] }], [], [miraPlugin]);
  assert.notEqual(prepare().status, 0);
  assert.equal(existsSync(writes), false);
  xjbMiraScope([], [{ id: miraPlugin.id, enabled: true }], [miraPlugin]);
  writeFileSync(path.join(work, 'slow-list'), '');
  const xjbPrepareMira = promisify(execFile);
  const results = await Promise.all([
    xjbPrepareMira('sh', [script], options),
    xjbPrepareMira('sh', [script], options),
  ]);
  for (const result of results) assert.doesNotMatch(result.stdout, /private/);
  const pending = prepare();
  assert.equal(pending.status, 0);
  assert.match(pending.stdout, /填写 URL/);
  assert.equal(prepare('codex').status, 0);
  assert.deepEqual(JSON.parse(readFileSync(snapshot, 'utf8')).servers.find(server => server.origin === 'codex'), codex);
  assert.deepEqual(readFileSync(writes, 'utf8').trim().split('\n').map(line => JSON.parse(line)), [{
    scope: 'global',
    server: { name: 'xjb-code', type: 'http', headers: { Authorization: 'Bearer ' }, agents: ['grok'] },
  }]);
});

test('公开入口在没有文档目录上下文时仍有完整导航地址', () => {
  let bundled = 0;
  for (const entry of entries) {
    for (const href of links(path.join(root, entry))) {
      assert.match(href, /^(?:https?:\/\/|#)/, `${entry}: ${href}`);
      if (!href.startsWith(prefix)) continue;
      const url = new URL(href);
      assert.match(url.pathname, /^\/0xdevelop\/xjb_coding\/(?:blob|tree)\/latest\//);
      const relative = decodeURIComponent(url.pathname.replace(/^\/0xdevelop\/xjb_coding\/(?:blob|tree)\/latest\//, ''));
      const target = path.resolve(root, relative);
      assert.ok(target.startsWith(root), href);
      const info = statSync(target);
      assert.equal(info.isDirectory(), url.pathname.includes('/tree/latest/'), href);
      if (info.isFile()) assert.ok(info.size > 0, href);
      bundled++;
    }
  }
  assert.ok(bundled > 0);
});

test('独立安装到不同用户目录后 drawio 的随包资料仍可离线读取', () => {
  mkdirSync(path.join(root, 'tmp'), { recursive: true });
  const work = mkdtempSync(path.join(root, 'tmp', 'plugin-links-'));
  const source = path.join(root, 'skills/drawio');
  for (const profile of ['用户甲/自定义 Skills/新版插件', 'user-b/extensions/1.2.3']) {
    const installed = path.join(work, profile, 'drawio');
    cpSync(source, installed, { recursive: true, filter: () => true });
    let checked = 0;
    for (const href of links(path.join(installed, 'SKILL.md'))) {
      const base = `${prefix}blob/latest/skills/drawio/`;
      if (!href.startsWith(base)) continue;
      const relative = decodeURIComponent(href.slice(base.length).split('#')[0]);
      assert.deepEqual(readFileSync(path.join(installed, relative)), readFileSync(path.join(source, relative)));
      checked++;
    }
    assert.equal(checked, 9);
  }
});
