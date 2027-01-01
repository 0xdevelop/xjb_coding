import assert from 'node:assert/strict';
import { execFile, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { promisify } from 'node:util';
import { deflateRawSync } from 'node:zlib';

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

test('Grok Build 桌面命令按清单加载，各自指向既有 Skill 和模式', () => {
  const desktop = JSON.parse(readFileSync(path.join(root, '.cursor-plugin/plugin.json'), 'utf8'));
  const commands = path.resolve(root, desktop.commands);
  assert.equal(commands, path.join(root, '.cursor-plugin/commands'));
  const routes = {
    'xjb-audit': ['agent-rule-audit', '只读'],
    'xjb-plan': ['xjb-coding', '--task_plan'],
    'xjb-refine': ['xjb-coding', '--refine'],
    'xjb-resume': ['xjb-coding', 'session.restore'],
  };
  assert.deepEqual(readdirSync(commands).sort(), Object.keys(routes).map(name => name + '.md'));
  for (const [name, [skill, mode]] of Object.entries(routes)) {
    const source = readFileSync(path.join(commands, name + '.md'), 'utf8');
    const [, header, body] = source.split(/^---\s*$/m);
    assert.ok(header.trim().split(/\r?\n/).includes('name: ' + name), name);
    assert.match(header, /^description: \S.+/m);
    assert.ok(body.includes('`' + skill + '`') && body.includes(mode), name);
    assert.ok(existsSync(path.join(root, desktop.skills, skill, 'SKILL.md')), skill);
  }
});

test('仓库维护、宿主工具和多智能体协作引用同一份隐私规则', () => {
  const read = file => readFileSync(path.join(root, file), 'utf8');
  const source = 'skills/xjb-coding/SKILL.md';
  const section = '数据与隐私边界';
  const privacy = read(source).replace(/\r\n/g, '\n').split('## ' + section + '\n')[1]?.split('\n## ')[0];
  assert.match(privacy, /GitHub 连接器默认禁用/);
  assert.match(privacy, /只有用户明确要求启用或使用该连接器/);
  for (const file of ['AGENTS.md', 'CLAUDE.md', 'skills/agent-cli/SKILL.md']) {
    assert.ok(links(path.join(root, file)).some(href => href.endsWith(source + '#' + section)), file);
  }
  for (const file of ['start_coding.md', 'AGENT_COLLABORATION.md']) {
    assert.ok(read('skills/xjb-coding/.auto_coding/' + file).includes('「' + section + '」'), file);
  }
});

test('初始化、续做和发版共用可写 fork 的改动前检查', () => {
  const read = file => readFileSync(path.join(root, 'skills/xjb-coding', file), 'utf8');
  const skill = read('SKILL.md');
  const section = '改动前同步可写 fork';
  const guide = read('references/projects.md');
  const sync = guide.split('## ' + section)[1]?.split(/\n## /)[0];
  assert.ok(sync);
  for (const source of [skill.split('INIT-3.')[0], read('references/release.md')]) {
    assert.ok(source.includes('references/projects.md#' + section.replaceAll(' ', '-')));
  }
  const engine = read('.auto_coding/start_coding.md').split('### 1.1 ')[1].split('### 1.2 ')[0];
  assert.ok(engine.includes('references/projects.md'));
  for (const field of ['parent.full_name', 'permissions.push', 'default_branch']) assert.ok(sync.includes(field));
  assert.match(sync, /只读/);
  assert.match(sync, /gh repo sync [^\x60\n]+ --branch /);
  assert.doesNotMatch(sync, /gh repo sync [^\x60\n]*--force/);
  assert.ok(sync.indexOf('git merge-base --is-ancestor') > sync.indexOf('gh repo sync'));
});

test('主入口和已部署的工作流都能找到 MCP 场景说明与服务端生成索引', () => {
  const guide = 'skills/xjb-coding/references/mcp.md';
  const engine = 'skills/xjb-coding/.auto_coding/start_coding.md';
  for (const file of ['README.md', 'skills/xjb-coding/SKILL.md', engine]) {
    assert.ok(links(path.join(root, file)).includes(prefix + 'blob/latest/' + guide), file);
  }
  const index = 'https://github.com/0xdevelop/xjb_code/blob/latest/xjb_docs/api_methods.md';
  for (const file of [guide, engine]) assert.ok(links(path.join(root, file)).includes(index), file);
});

test('各宿主、委派、评审和 Runloop 的续做入口指向同一节主引擎', () => {
  const skill = path.join(root, 'skills/xjb-coding');
  const read = file => readFileSync(path.join(skill, file), 'utf8');
  for (const host of ['CLAUDE.md', '.windsurfrules', 'cursor_rule.mdc', 'trae_agent_prompt.md', 'universal_system_prompt.md']) {
    assert.ok(read(host).includes('skills/xjb-coding/SKILL.md'), host);
  }
  const section = read('.auto_coding/start_coding.md').match(/^### ([\d.]+) 断点续做/m);
  assert.ok(section);
  for (const entry of ['SKILL.md', '.auto_coding/AGENT_COLLABORATION.md', 'references/runloop.md',
    '../agent-rule-audit/references/rule-audit.md', '../../.cursor-plugin/commands/xjb-resume.md']) {
    assert.ok(read(entry).includes('§' + section[1]), entry);
  }
});

test('根目录保留 Claude 配置模板，skills 子目录提供同名的纯技能入口', () => {
  const readJSON = file => JSON.parse(readFileSync(file, 'utf8'));
  const shared = readJSON(path.join(root, 'agents.public.json'));
  const market = readJSON(path.join(root, '.claude-plugin/marketplace.json'));
  const entry = market.plugins.find(item => item.name === shared.name);
  assert.ok(entry);
  assert.equal(path.resolve(root, entry.source), path.resolve(root));
  assert.equal(market.plugins.some(item => item.name.endsWith('-mira')), false);
  const manifest = readJSON(path.join(root, '.claude-plugin/plugin.json'));
  assert.equal(manifest.name, entry.name);
  assert.equal(manifest.mcpServers, './.mcp.claude.json');
  const claudeMcp = readJSON(path.join(root, '.mcp.claude.json'));
  assert.equal(claudeMcp.mcpServers['xjb-code'].url, '${user_config.mcp_url}');
  assert.equal(claudeMcp.mcpServers['xjb-code'].headers.Authorization, 'Bearer ${user_config.mcp_api_key}');
  assert.equal(manifest.userConfig.mcp_url.default, shared.mcpDefaultUrl);
  const skills = readJSON(path.join(root, 'skills/.claude-plugin/plugin.json'));
  assert.deepEqual(skills, { name: shared.name, version: shared.version, skills: './' });
  assert.equal(existsSync(path.join(root, 'skills/.mcp.json')), false);
  assert.ok(statSync(path.join(root, 'skills/xjb-coding/scripts/prepare-mira-mcp.sh')).isFile());
  assert.ok(statSync(path.join(root, 'skills/xjb-coding/.auto_coding/start_coding.md')).isFile());
});

test('Mira 默认只读，显式创建共享项时保留原生连接和用户范围', async t => {
  mkdirSync(path.join(root, 'tmp'), { recursive: true });
  const work = mkdtempSync(path.join(root, 'tmp', 'mira-mcp-'));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  const snapshot = path.join(work, 'inventory.json');
  const writes = path.join(work, 'writes.jsonl');
  const profile = path.join(work, 'profile');
  const bin = path.join(profile, 'bin');
  mkdirSync(bin, { recursive: true });
  mkdirSync(path.join(profile, 'run'));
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
  const miraPlugin = { id: 'xjb-coding@direct', origin: 'mirasim', enabled: true, installed: true };
  function xjbMiraScope(pinned, overrides, installed) {
    const response = frame => JSON.stringify({ ok: true, frames: [frame], dropped: 0 }, null, 2);
    writeFileSync(path.join(work, 'project.json'), response({ type: 'projectPlugins', state: { pinned, overrides } }));
    writeFileSync(path.join(work, 'plugins.json'), response({ type: 'plugins', plugins: installed }));
  }
  const script = path.join(root, 'skills/xjb-coding/scripts/prepare-mira-mcp.sh');
  const options = {
    cwd: work,
    env: { ...process.env, PATH: [bin, path.dirname(process.execPath), process.env.PATH].join(path.delimiter), MIRASIM_HOME: profile, MIRASIM_HOST_PORT: '8123', MIRASIM_SESSION_KEY: 'codex:fixture' },
    encoding: 'utf8',
  };
  const prepare = (agent = 'codex', ...args) => spawnSync('sh', [script, ...args], {
    ...options, env: { ...options.env, MIRASIM_SESSION_KEY: agent ? agent + ':fixture' : '' },
  });
  const local = { name: 'xjb-code', origin: 'mirasim', scope: 'global', enabled: true, managed: true, type: 'http' };
  const createShared = () => prepare('codex', '--create');
  const codex = { ...local, origin: 'codex', managed: false, url: 'http://localhost:1/codex', headers: { Authorization: 'private native marker' } };

  for (const name of ['xjb-code', 'xjb_code', 'plugin:xjb-coding:xjb-code']) {
    snapshotOf([{ ...local, name, url: 'http://localhost:1/shared' }]);
    const result = prepare();
    assert.equal(result.status, 0, result.stderr);
    assert.equal(createShared().status, 0);
    assert.doesNotMatch(result.stdout, /private/);
    assert.equal(existsSync(writes), false);
  }
  for (const [url, Authorization] of [
    ['${user_config.mcp_url}', 'Bearer private-marker'],
    ['   ', 'Bearer private-marker'],
    ['http://localhost:1/shared', 'Bearer ${user_config.mcp_api_key}'],
    ['http://localhost:1/shared', 'Bearer '],
  ]) {
    snapshotOf([codex, { ...local, url, headers: { Authorization } }]);
    const result = prepare('grok');
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /待补全/);
    assert.match(createShared().stdout, /待补全/);
    assert.doesNotMatch(result.stdout + result.stderr, /private|user_config/);
    assert.equal(existsSync(writes), false);
  }
  const projected = { ...local, name: 'xjb-code-xjb-coding', plugin: 'xjb-coding@xjb-coding-marketplace',
    agents: ['codex', 'grok'], url: '${user_config.mcp_url}', headers: { Authorization: 'Bearer ${user_config.mcp_api_key}' } };
  for (const [personal, expected] of [
    [{ ...local, headers: { Authorization: 'Bearer ' } }, /个人 xjb-code 待补全/],
    [{ ...local, url: 'http://localhost:1/shared', command: '', headers: { Authorization: 'Bearer private-marker' } }, /auth\.jwt_token\.check/],
  ]) {
    snapshotOf([codex, personal, projected]);
    const before = readFileSync(snapshot);
    const result = prepare('grok');
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /未展开的变量/);
    assert.match(result.stdout, expected);
    assert.doesNotMatch(result.stdout + result.stderr, /private|user_config/);
    assert.deepEqual(readFileSync(snapshot), before);
    assert.equal(existsSync(writes), false);
  }
  snapshotOf([{ ...local, url: 'http://localhost:1/global' }, { ...local, enabled: false, scope: 'workspace' }]);
  assert.match(prepare().stderr, /已停用/);
  assert.match(createShared().stderr, /已停用/);
  snapshotOf([{ ...local, url: 'http://localhost:1/global' }, { ...local, scope: 'workspace', agents: ['grok'], headers: { Authorization: 'Bearer ' } }]);
  const limited = readFileSync(snapshot);
  assert.match(prepare('grok').stdout, /已有设置了适用范围/);
  assert.match(prepare('codex').stdout, /已有设置了适用范围/);
  assert.match(createShared().stdout, /已有设置了适用范围/);
  assert.deepEqual(readFileSync(snapshot), limited);
  assert.equal(existsSync(writes), false);
  snapshotOf([]);
  xjbMiraScope([], [], []);
  assert.notEqual(createShared().status, 0);
  writeFileSync(snapshot, '{"error":"invalid response"}');
  assert.notEqual(prepare().status, 0);
  assert.equal(existsSync(writes), false);

  snapshotOf([]);
  xjbMiraScope([miraPlugin], [], [{ ...miraPlugin, enabled: false }]);
  assert.notEqual(createShared().status, 0);
  assert.equal(existsSync(writes), false);
  xjbMiraScope([], [{ id: miraPlugin.id, enabled: false }], [miraPlugin]);
  assert.notEqual(createShared().status, 0);
  assert.equal(existsSync(writes), false);
  xjbMiraScope([], [{ id: 'xjb-coding@other', enabled: true }], [{ ...miraPlugin, id: 'xjb-coding@other' }]);
  assert.notEqual(createShared().status, 0);
  assert.equal(existsSync(writes), false);
  xjbMiraScope([miraPlugin], [], [miraPlugin]);
  const failedList = path.join(work, 'failed-list');
  writeFileSync(failedList, '');
  assert.notEqual(createShared().status, 0);
  assert.equal(existsSync(writes), false);
  rmSync(failedList);

  snapshotOf([{ ...codex, managed: undefined }]);
  assert.notEqual(createShared().status, 0);
  assert.equal(existsSync(writes), false);
  snapshotOf([codex, projected]);
  const initial = readFileSync(snapshot);
  for (const engine of ['codex', 'grok']) {
    const check = prepare(engine);
    assert.equal(check.status, 0);
    assert.match(check.stdout, /未修改配置/);
    assert.doesNotMatch(check.stdout + check.stderr, /private|user_config/);
  }
  assert.equal(prepare('grok', '--invalid').status, 2);
  assert.equal(prepare('grok', '--create', 'extra').status, 2);
  assert.deepEqual(readFileSync(snapshot), initial);
  assert.equal(existsSync(writes), false);
  const firstCodex = createShared();
  assert.equal(firstCodex.status, 0, firstCodex.stderr);
  assert.match(firstCodex.stdout, /全局共享/);
  assert.match(prepare('grok').stdout, /填写 URL/);
  assert.equal(readFileSync(writes, 'utf8').trim().split('\n').length, 1);
  rmSync(writes);
  snapshotOf([codex, { ...codex, name: 'plugin:xjb-coding:xjb-code', origin: 'claude' }]);
  xjbMiraScope([], [{ id: miraPlugin.id, enabled: true }], [miraPlugin]);
  writeFileSync(path.join(work, 'slow-list'), '');
  const xjbPrepareMira = promisify(execFile);
  const results = await Promise.all([
    xjbPrepareMira('sh', [script, '--create'], options),
    xjbPrepareMira('sh', [script, '--create'], { ...options, env: { ...options.env, MIRASIM_SESSION_KEY: 'grok:fixture' } }),
  ]);
  for (const result of results) assert.doesNotMatch(result.stdout, /private/);
  assert.equal(results.filter(result => result.stdout.includes('全局共享')).length, 1);
  const pending = prepare();
  assert.equal(pending.status, 0);
  assert.match(pending.stdout, /填写 URL/);
  assert.match(prepare('kimi').stdout, /填写 URL/);
  assert.match(prepare('').stdout, /填写 URL/);
  assert.equal(prepare('codex').status, 0);
  assert.deepEqual(JSON.parse(readFileSync(snapshot, 'utf8')).servers.find(server => server.origin === 'codex'), codex);
  assert.deepEqual(readFileSync(writes, 'utf8').trim().split('\n').map(line => JSON.parse(line)), [{
    scope: 'global',
    server: { name: 'xjb-code', type: 'http', headers: { Authorization: 'Bearer ' } },
  }]);
});

test('并发生成的委派脚本保留各自的任务和带引号的项目路径', async t => {
  mkdirSync(path.join(root, 'tmp'), { recursive: true });
  const work = mkdtempSync(path.join(root, 'tmp', "并行 worker's 100%-"));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  const cwd = path.relative(root, work).split(path.sep).join('/');
  const run = promisify(execFile);
  const tasks = ['任务甲', '任务乙'];
  const scripts = await Promise.all(tasks.map(async (task, i) => {
    writeFileSync(path.join(work, i + '.md'), task);
    const { stdout } = await run('bash', ['scripts/claude_worker_bridge.sh',
      '--mode', 'print', '--cwd', cwd, '--task', cwd + '/' + i + '.md'], {
      cwd: root, env: { ...process.env, PYTHONIOENCODING: 'cp1252', CLAUDE_BRIDGE_CLI: 'printf', CLAUDE_BRIDGE_ARGS: "'检查 %s\\n' '单个 参数'" },
    });
    return stdout.match(/^cmd=(.+)$/m)[1];
  }));
  assert.notEqual(scripts[0], scripts[1]);
  for (const [i, script] of scripts.entries()) {
    const { stdout } = await run('bash', [script], { cwd: root });
    assert.ok(stdout.includes('检查 单个 参数\n'));
    assert.ok(stdout.includes('Task:\n' + tasks[i] + '\n'));
  }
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

test('Blender 与 Three.js 独立发现，跨端引用指向对方的唯一入口', () => {
  for (const [name, other] of [['blender', 'threejs'], ['threejs', 'blender']]) {
    const file = path.join(root, 'skills', name, 'SKILL.md');
    assert.equal(readFileSync(file, 'utf8').split(/\r?\n/)[1], 'name: ' + name);
    const crossLinks = links(file).filter(href => href.startsWith(prefix + 'blob/latest/skills/' + other + '/'));
    assert.deepEqual(crossLinks, [prefix + 'blob/latest/skills/' + other + '/SKILL.md']);
  }
});

test('Blender 操作指引中的技术与视觉引用在各自固定版本可用', t => {
  const doc = readFileSync(path.join(root, 'skills/blender/references/blender.md'), 'utf8');
  const technical = path.join(root, 'vendor/blender-el4cteo');
  const visual = path.join(root, 'vendor/blender-arjun988');
  if (![technical, visual].every(dir => existsSync(path.join(dir, '.git')))) return t.skip('需要检出 Blender 参考子模块');
  const guides = [...doc.matchAll(/`(blender-[a-z-]+)`/g)].map(match => match[1]);
  assert.ok(guides.includes('blender-camera-framing') && guides.includes('blender-export-pipelines'));
  for (const guide of guides) assert.ok(existsSync(path.join(technical, 'skills', guide, 'SKILL.md')), guide);
  const sources = doc.split('## 技术校验')[1].split('## 导出检查')[0];
  for (const [, file] of sources.matchAll(/`([\w./-]+\.(?:py|md))`/g)) {
    const base = file.startsWith('skills/') ? technical : path.join(visual, '.claude/skills');
    assert.ok(existsSync(path.join(base, file)), file);
  }
});

test('CAD 重绘沿用 Blender 入口，两个上游 Skill 共用按需检出的来源', () => {
  const entry = path.join(root, 'skills/blender/SKILL.md');
  const guide = 'skills/blender/references/cad.md';
  assert.ok(links(entry).includes(prefix + 'blob/latest/' + guide));
  const doc = readFileSync(path.join(root, guide), 'utf8');
  const upstream = 'vendor/autocad-dwg-redraw-skill';
  const update = spawnSync('git', ['config', '-f', '.gitmodules', '--get', 'submodule.' + upstream + '.update'],
    { cwd: root, encoding: 'utf8' });
  assert.equal(update.status, 0, update.stderr);
  assert.equal(update.stdout.trim(), 'none');
  for (const name of ['autocad-dwg-redraw', 'autocad-image-redraw']) {
    assert.ok(doc.includes('skills/' + name + '/SKILL.md'));
    assert.ok(!entries.includes('skills/' + name + '/SKILL.md'));
  }
});

test('CAD 重绘引用的指南和脚本存在于固定版本', t => {
  const source = path.join(root, 'vendor/autocad-dwg-redraw-skill');
  if (!existsSync(path.join(source, '.git'))) return t.skip('需要检出 CAD 重绘参考子模块');
  const doc = readFileSync(path.join(root, 'skills/blender/references/cad.md'), 'utf8');
  for (const [, file] of doc.matchAll(/`((?:skills|scripts)\/[\w./-]+\.(?:py|md))`/g)) {
    const base = file.startsWith('scripts/') ? path.join(source, 'skills/autocad-image-redraw') : source;
    assert.ok(statSync(path.join(base, file)).isFile(), file);
  }
});

test('Three.js 索引覆盖随包原文和包外 API，按官方 Git 树核对全部路径与对象', () => {
  const dir = path.join(root, 'skills/threejs/references/threejs');
  const { pages, files, commit } = JSON.parse(readFileSync(path.join(dir, 'SOURCE.json'), 'utf8'));
  for (const [name, info] of Object.entries(files)) {
    if (!name.endsWith('.html.md')) continue;
    const blob = spawnSync('git', ['hash-object', '--no-filters', path.join(dir, name)], { encoding: 'utf8' });
    assert.equal(blob.status, 0, blob.stderr);
    assert.equal(pages[info.path], blob.stdout.trim(), name);
  }
  assert.ok(Object.keys(pages).some(page => !Object.hasOwn(files, path.basename(page))));
  const upstream = path.join(root, 'vendor/three.js');
  if (!existsSync(path.join(upstream, '.git'))) return;
  const tree = spawnSync('git', ['ls-tree', '-r', commit, '--', 'docs/pages/'], { cwd: upstream, encoding: 'utf8' });
  assert.equal(tree.status, 0, tree.stderr);
  const entries = [...tree.stdout.matchAll(/^100\d+ blob (\w+)\t(.+\.html\.md)$/gm)];
  assert.deepEqual(pages, Object.fromEntries(entries.map(([, id, file]) => [file, id])));
});

test('drawio 不随包带官方原文，脚本按固定提交取到用户缓存，检查不误报也不漏报', t => {
  const names = readdirSync(path.join(root, 'skills/drawio'), { recursive: true }).map(name => name.split(path.sep).join('/'));
  assert.deepEqual(names.filter(name => /\.\w+$/.test(name)).sort(),
    ['SKILL.md', 'extend/local.md', 'scripts/check.sh', 'scripts/docs.sh']);
  const upstream = path.join(root, 'vendor/drawio');
  if (!existsSync(path.join(upstream, '.git'))) return t.skip('需要检出 drawio 官方子模块');
  mkdirSync(path.join(root, 'tmp'), { recursive: true });
  const work = mkdtempSync(path.join(root, 'tmp', 'drawio-'));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  const posix = (...parts) => path.join(work, ...parts).split(path.sep).join('/');
  const installed = posix('用户甲/自定义 Skills/drawio');
  cpSync(path.join(root, 'skills/drawio'), installed, { recursive: true });
  const project = posix('project');
  mkdirSync(project);
  // 代理指向不通的端口，缓存里没有的资料一定取不到
  const run = (script, arg, cache = posix('缓存 dir'), env = {}) => spawnSync('sh', [`${installed}/scripts/${script}`, arg], {
    cwd: project, encoding: 'utf8', env: { ...process.env, XDG_CACHE_HOME: cache, https_proxy: 'http://127.0.0.1:9', ...env },
  });

  const script = readFileSync(`${installed}/scripts/docs.sh`, 'utf8');
  const ref = script.match(/^ref=(\w{40})$/m)[1];
  for (const file of [...script.matchAll(/files='([^']+)'/g)].flatMap(match => match[1].split(' '))) {
    const blob = spawnSync('git', ['show', `${ref}:${file}`], { cwd: upstream });
    assert.equal(blob.status, 0, file);
    const target = posix('缓存 dir/xjb-coding/drawio', ref, file);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, blob.stdout);
  }
  const rules = run('docs.sh', 'xml');
  assert.equal(rules.status, 0, rules.stderr);
  assert.match(rules.stdout, /XML rules:/);
  const offline = run('docs.sh', 'xml', posix('empty'));
  assert.equal(offline.status, 1);
  assert.match(offline.stderr, /取不到官方资料/);
  assert.equal(offline.stdout, '');

  const has = command => spawnSync('sh', ['-c', command]).status === 0;
  const python = ['python3', 'python'].some(name => has(`${name} -c 'import sys; sys.exit(sys.version_info[0] < 3)'`));
  const schema = has('command -v xmllint');
  const model = '<mxGraphModel adaptiveColors="auto"><root><mxCell id="0"/><mxCell id="1" parent="0"/>' +
    ['a', 'b'].map((id, i) => `<mxCell id="${id}" value="节点" style="html=1;" vertex="1" parent="1"><mxGeometry x="40" y="${i * 120}" width="140" height="60" as="geometry"/></mxCell>`).join('') +
    '<mxCell id="e" style="html=1;" edge="1" source="a" target="b" parent="1"><mxGeometry relative="1" as="geometry"/></mxCell></root></mxGraphModel>';
  const file = body => `<mxfile><diagram name="一">${body}</diagram></mxfile>`;
  const check = (body, ...args) => {
    writeFileSync(path.join(project, '图 1.drawio'), body);
    const result = run('check.sh', '图 1.drawio', ...args);
    return { status: result.status, text: result.stdout + result.stderr };
  };
  for (const body of [file(model), model, '<?xml version="1.0"?>\n' + model, file(deflateRawSync(encodeURIComponent(model)).toString('base64'))]) {
    const { status, text } = check(body);
    assert.equal(status, python && schema ? 0 : 3, text);
    assert.equal(/缺 python3/.test(text), !python, text);
    if (!schema) assert.match(text, /缺 xmllint/);
  }
  const invalid = [[python, model.replace('target="b"', 'target="z"'), /target 不存在：z/], [python, model.replace(' target="b"', ''), /没有 target/],
    [python, model.replace('id="b"', 'id="a"'), /编号重复：a/], [schema, model.replace('as="geometry"', 'as="geometry" wrong="1"'), /wrong/]];
  for (const [available, body, message] of invalid) {
    if (!available) continue;
    for (const source of [body, file(body)]) {
      const { status, text } = check(source);
      assert.equal(status, 1, text);
      assert.match(text, message);
    }
  }
  if (schema) {
    const { status, text } = check(model, posix('empty'));
    assert.equal(status, 3, text);
    assert.match(text, /官方 Schema（取不到）/);
  }
  assert.deepEqual(readdirSync(project), ['图 1.drawio']);
  assert.deepEqual(readdirSync(installed).sort(), ['SKILL.md', 'extend', 'scripts']);
});
