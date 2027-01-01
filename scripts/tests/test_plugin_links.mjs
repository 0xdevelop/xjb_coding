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
  assert.deepEqual(skills, { name: shared.name, version: shared.version.slice(1), skills: './' });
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

// 用本机仓库代替官方仓库，脚本照常运行 git
function docsFixture(t, sources) {
  mkdirSync(path.join(root, 'tmp'), { recursive: true });
  const work = mkdtempSync(path.join(root, 'tmp', '按需 资料-'));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  const posix = (...parts) => path.join(...parts).split(path.sep).join('/');
  writeFileSync(path.join(work, 'gitconfig'), '[user]\n\tname = Test\n\temail = fixture@example.invalid\n[uploadpack]\n\tallowFilter = true\n' +
    Object.entries(sources).map(([url, dir]) => `[url "${posix(path.isAbsolute(dir) ? dir : path.join(work, dir))}"]\n\tinsteadOf = ${url}\n`).join(''));
  const env = { ...process.env, XDG_CACHE_HOME: posix(work, '缓存'), GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: posix(work, 'gitconfig'),
    GIT_ALLOW_PROTOCOL: 'file', LC_ALL: 'C.UTF-8' }; // macOS 的 bash 在这个语言环境下会把变量后紧跟的中文当成变量名
  for (const key of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE']) delete env[key];
  const run = (command, args, cwd = work) => {
    const result = spawnSync(command, args, { cwd, env, encoding: 'utf8' });
    return { status: result.status, stdout: result.stdout, text: result.stdout + result.stderr };
  };
  return { work, posix, run, env };
}
const docsScripts = readdirSync(path.join(root, 'skills')).map(name => path.join(root, 'skills', name, 'scripts/docs.sh')).filter(existsSync);

test('docs.sh 各技能只有来源配置不同', () => {
  const common = docsScripts.map(file => readFileSync(file, 'utf8').split('# ---- 以下各技能逐字相同')[1]);
  assert.ok(docsScripts.length > 1 && common[0]);
  for (const part of common) assert.equal(part, common[0]);
});

test('threejs 按项目安装的版本查文档，查不到时报错，不换版本', t => {
  const { work, posix, run, env } = docsFixture(t, { 'https://github.com/mrdoob/three.js.git': 'three' });
  const upstream = path.join(work, 'three');
  const release = (tag, files) => {
    if (existsSync(path.join(upstream, 'docs'))) rmSync(path.join(upstream, 'docs'), { recursive: true });
    for (const [file, text] of Object.entries(files)) {
      mkdirSync(path.dirname(path.join(upstream, file)), { recursive: true });
      writeFileSync(path.join(upstream, file), text);
    }
    for (const args of [['add', '--', 'docs'], ['commit', '-qm', tag], ['tag', tag]]) assert.equal(run('git', args, upstream).status, 0);
  };
  mkdirSync(upstream);
  run('git', ['init', '-q'], upstream);
  release('r160', { 'docs/api/en/core/Clock.html': 'clock r160 near plane\n', 'docs/api/zh/core/Clock.html': '时钟\n', 'docs/examples/en/Near.html': 'near plane\n' });
  release('r182', { 'docs/pages/Clock.html': 'clock r182\n' });
  release('r188', { 'docs/pages/Clock.html': 'html\n', 'docs/pages/Clock.html.md': 'clock r188\n' });
  const installed = posix(work, '单独安装/threejs');
  cpSync(path.join(root, 'skills/threejs'), installed, { recursive: true });
  const app = path.join(work, '项目/apps/web');
  mkdirSync(app, { recursive: true });
  mkdirSync(path.join(work, '项目/node_modules/three'), { recursive: true });
  const use = version => writeFileSync(path.join(work, '项目/node_modules/three/package.json'), JSON.stringify({ name: 'three', version }, null, 2));
  // 项目写的是版本范围，实际安装在上级目录
  writeFileSync(path.join(app, 'package.json'), '{"dependencies":{"three":"^0.150.0"}}\n');
  const docs = (...args) => run('sh', [installed + '/scripts/docs.sh', 'three', ...args], app);
  for (const [version, page] of [['0.160.1', 'docs/api/en/core/Clock.html\nclock r160 near plane'], ['0.182.0', 'docs/pages/Clock.html\nclock r182'], ['0.188.0', 'docs/pages/Clock.html.md\nclock r188']]) {
    use(version);
    const { status, stdout, text } = docs('clock');
    assert.equal(status, 0, text);
    assert.ok(stdout.endsWith('/' + page + '\n'), stdout);
    assert.ok(text.includes(version), text);
  }
  assert.match(docs('Clock', '0.160.0').stdout, /clock r160/);
  const many = docs('Clock', 'Nothing', 'Near', 'near plane', 'Nowhere', '0.160.0');
  assert.equal(many.status, 1, many.text);
  assert.match(many.text, /资料里没有：Nothing Nowhere\n/);
  const paths = many.stdout.split('\n').filter(line => line.startsWith('/') || /^\w:/.test(line)).map(line => path.posix.basename(line));
  assert.deepEqual(paths.splice(0, 2).sort(), ['Clock.html', 'Near.html']); // 正文里有“near plane”的文件，顺序不定
  assert.deepEqual(paths, ['Clock.html', 'Near.html', 'Clock.html', 'Near.html']); // 先列出全部页面，再逐页打印
  assert.ok(many.stdout.endsWith('/Near.html\nnear plane\n'), many.stdout);
  assert.equal(docs('0.160.0').status, 2);
  const list = docs('near plane', 'r160');
  assert.deepEqual(list.stdout.trim().split('\n').map(line => path.posix.basename(line)).sort(), ['Clock.html', 'Near.html']);
  for (const [args, message] of [[['Clock', '0.170.0'], /取不到 .*r170/], [['Nothing'], /没有：Nothing\n/]]) {
    const { status, stdout, text } = docs(...args);
    assert.equal(status, 1, text);
    assert.equal(stdout, '');
    assert.match(text, message);
  }
  run('git', ['rm', '-rq', 'docs'], upstream);
  writeFileSync(path.join(upstream, 'README.md'), 'Clock\n');
  for (const args of [['add', '--', 'README.md'], ['commit', '-qm', 'r189'], ['tag', 'r189']]) run('git', args, upstream);
  const moved = docs('Clock', '0.189.0');
  assert.equal(moved.status, 1, moved.text);
  assert.match(moved.text, /没有已知的资料目录/);
  // 取失败后不留残缺的资料，下次能重新取
  release('r170', { 'docs/api/en/core/Clock.html': 'clock r170\n' });
  assert.match(docs('Clock', '0.170.0').stdout, /clock r170/);
  // 从 git hook 里调用，用户的仓库和 hook 都不受影响
  const other = path.join(work, 'other');
  mkdirSync(path.join(work, 'hooks'));
  writeFileSync(path.join(work, 'hooks/post-checkout'), '#!/bin/sh\nexit 1\n', { mode: 0o755 });
  run('git', ['init', '-q', 'other']);
  run('git', ['config', '--file', 'gitconfig', 'core.hooksPath', posix(work, 'hooks')]);
  const config = readFileSync(path.join(other, '.git/config'));
  Object.assign(env, { GIT_DIR: posix(other, '.git'), GIT_WORK_TREE: posix(other), XDG_CACHE_HOME: posix(work, '缓存2') });
  assert.match(docs('Clock', '0.160.0').stdout, /clock r160/);
  assert.deepEqual(readFileSync(path.join(other, '.git/config')), config);
  rmSync(path.join(work, '项目/node_modules'), { recursive: true });
  assert.match(docs('Clock').text, /没有指定或找到安装的版本/);
  assert.deepEqual(readdirSync(app), ['package.json']);
  assert.deepEqual(readdirSync(installed).sort(), ['SKILL.md', 'assets', 'scripts']);
});

test('threejs 名字检查按所用版本的源码核对，能发现不存在的名字和路径', t => {
  const { work, posix, run } = docsFixture(t, { 'https://github.com/mrdoob/three.js.git': 'three' });
  const put = (file, text) => {
    mkdirSync(path.dirname(path.join(work, file)), { recursive: true });
    writeFileSync(path.join(work, file), text);
  };
  // 新版把 Timer 移进核心，旧版只在 addons 里
  const release = (at, version, core) => {
    put(at + '/package.json', JSON.stringify({ version, exports: { '.': { import: './build/three.module.js' }, './addons/*': './examples/jsm/*' } }));
    put(at + '/build/three.core.js', `class Scene {}\nexport { Scene, Mesh$1 as Mesh${core} };\n`);
    put(at + '/build/three.module.js', "export * from './three.core.js';\nexport class WebGLRenderer {}\n");
    put(at + '/examples/jsm/misc/Timer.js', 'class Timer {}\nexport { Timer };\n');
  };
  run('git', ['init', '-q', 'three']);
  release('three', '0.179.0', ', Timer');
  put('three/docs/pages/Scene.html', 'scene\n');
  for (const args of [['add', '--', 'package.json', 'build', 'examples', 'docs'], ['commit', '-qm', 'r179'], ['tag', 'r179']]) assert.equal(run('git', args, path.join(work, 'three')).status, 0);
  release('app/node_modules/three', '0.170.0', '');
  put('app/node_modules/@types/three/index.d.ts', 'export type ColorRepresentation = string;\n');
  const script = path.join(root, 'skills/threejs/scripts/check.mjs');
  const check = (file, text, ...args) => {
    put(file, text);
    return run(process.execPath, [script, posix(work, file), ...args]);
  };
  // 先查过同一版本的文档，不影响取源码包
  assert.equal(run('sh', [posix(root, 'skills/threejs/scripts/docs.sh'), 'three', 'Scene', '0.179.0']).status, 0);
  const passes = [
    ['app/src/a.js', "import * as THREE from 'three'; // THREE.Gone\nimport { Timer as T } from 'three/addons/misc/Timer.js';\nnew THREE.Scene(); const url = 'https://x/'; other.THREE.Gone;"],
    ['app/src/b.js', 'import{Mesh,\n  WebGLRenderer as R}from"three";'],
    ['app/src/c.ts', "import type { Gone } from 'three';\nimport * as THREE from 'three';\nlet c: THREE.ColorRepresentation;"],
    ['app/src/d.js', "import { Timer } from 'three';", '0.179.0'],
    ['cdn/e.html', '<script type="importmap">{"imports":{"three":"https://unpkg.com/three@0.179.0/build/three.module.js"}}</script><script type="module">import { Timer } from \'three\';</script>'],
    ['cdn/f.html', "<script type=\"module\">import { Timer } from 'https://cdn.jsdelivr.net/npm/three@0.179.0/build/three.module.js';</script>"],
  ];
  for (const args of passes) {
    const { status, text } = check(...args);
    assert.equal(status, 0, args[0] + '\n' + text);
    assert.match(text, /名字检查通过/);
  }
  const fails = [
    ['app/src/a.js', "import { Scene, Timer } from 'three';", /0\.170\.0 的 'three' 里没有 Timer/],
    ['app/src/a.js', "import * as T from 'three';\nnew T.Timer();", /没有 Timer/],
    ['app/src/a.js', "const { Gone } = await import('three');", /没有 Gone/],
    ['app/src/a.js', "const T = require('three'); T.Gone;", /没有 Gone/],
    ['app/src/a.js', "import THREE from 'three';", /没有 default/],
    ['app/src/a.js', "import { Timer } from 'three/addons/misc/Timer';", /没有 'three\/addons\/misc\/Timer'/],
    ['app/src/a.js', "import { Gone } from 'three/addons/misc/Timer.js';", /没有 Gone/],
    ['app/src/a.ts', "import * as THREE from 'three';\nlet c: THREE.Gone;", /没有 Gone/],
    ['cdn/g.html', '<script src="https://unpkg.com/three@0.179.0/build/three.min.js"></script><script>new THREE.Gone()</script>', /0\.179\.0 的 'three' 里没有 Gone/],
    ['app/src/a.js', 'console.log(1)', /没有检查/],
    ['cdn/h.js', "import { Scene } from 'three';", /没有找到安装的 three/],
  ];
  for (const [file, text, message] of fails) {
    const result = check(file, text);
    assert.equal(result.status, 1, text + '\n' + result.text);
    assert.match(result.text, message);
    assert.doesNotMatch(result.text, /检查通过/);
  }
  const missing = check('app/src/a.js', "import { Scene } from 'three';", '0.100.0');
  assert.equal(missing.status, 1);
  assert.match(missing.text, /取不到 three 0\.100\.0/);
});

test('Blender API 按版本只打印要查的那一项，没有的名字会报错', { skip: process.platform === 'win32' }, t => {
  const { work, posix, run, env } = docsFixture(t, {});
  const site = path.join(work, 'site/4.2');
  mkdirSync(site, { recursive: true });
  const item = name => `<dt class="sig" id="${name}">\n<span>${name}</span>(a=<em>1</em>)</dt>\n<dd><p>about ${name} &lt;ok&gt;</p></dd>\n`;
  const html = body => `<nav>menu</nav><article role="main">\n${body}</article>\n<p>footer</p>\n`;
  writeFileSync(path.join(site, 'index.html'), html(''));
  writeFileSync(path.join(site, 'bpy.ops.mesh.html'), html(item('bpy.ops.mesh.a') + item('bpy.ops.mesh.ab') + item('bpy.ops.mesh.c')));
  mkdirSync(path.join(work, 'bin'));
  // 代替 curl，从本地目录取页面
  writeFileSync(path.join(work, 'bin/curl'), '#!/bin/sh\nfor url in "$@"; do :; done\nwhile [ "$1" != -o ]; do shift; done\n[ -z "${DOWN:-}" ] || exit 7\n' +
    `file="${posix(work, 'site')}/\${url#https://docs.blender.org/api/}"\nif [ -f "$file" ]; then cp "$file" "$2"; printf 200; else printf 404; fi\n`, { mode: 0o755 });
  env.PATH = path.join(work, 'bin') + path.delimiter + env.PATH;
  const api = (...args) => run('sh', [path.join(root, 'skills/blender/scripts/api.sh'), ...args]);
  const one = api('bpy.ops.mesh.a', '4.2.3');
  assert.equal(one.status, 0, one.text);
  assert.match(one.stdout, /^https:\/\/docs\.blender\.org\/api\/4\.2\/bpy\.ops\.mesh\.html#bpy\.ops\.mesh\.a\n/);
  assert.match(one.stdout, /bpy\.ops\.mesh\.a\(a=1\)\nabout bpy\.ops\.mesh\.a <ok>/);
  assert.doesNotMatch(one.stdout, /mesh\.ab|mesh\.c|menu|footer/);
  assert.match(api('bpy.ops.mesh', '4.2').stdout, /about bpy\.ops\.mesh\.a [\s\S]*about bpy\.ops\.mesh\.c /);
  const mixed = api('bpy.ops.mesh.gone', 'bpy.ops.mesh.c', 'bpy.none.x', '4.2');
  assert.equal(mixed.status, 1, mixed.text);
  assert.match(mixed.text, /about bpy\.ops\.mesh\.c/);
  assert.match(mixed.text, /没有：bpy\.ops\.mesh\.gone bpy\.none\.x\n/);
  assert.match(api('bpy.ops.mesh', '9.9').text, /没有 Blender 9\.9/);
  env.DOWN = '1';
  const down = api('bpy.ops.mesh', '4.2');
  assert.equal(down.status, 1);
  assert.match(down.text, /连不上/);
});

const urls = Object.fromEntries(docsScripts.flatMap(file =>
  [...readFileSync(file, 'utf8').matchAll(/repo=(\S+)\n\s+ref=\w+ # (vendor\/\S+)/g)].map(match => [match[1], path.join(root, match[2])])));
const checkedOut = Object.values(urls).every(dir => existsSync(path.join(dir, '.git')));

test('说明里写的取资料命令在固定版本都能读到原文', { skip: !checkedOut && '需要检出官方子模块' }, t => {
  const { run } = docsFixture(t, urls);
  const commands = docsScripts.flatMap(script => {
    const dir = path.join(path.dirname(script), '..');
    const pages = readdirSync(dir, { recursive: true }).filter(name => name.endsWith('.md')).map(name => readFileSync(path.join(dir, name), 'utf8'));
    // 写了版本的例子要联网，不在这里试
    return [...pages.join('\n').matchAll(/docs\.sh" (\S+) ([^`\r\n]+)\r?$/gm)].map(match => [script, match[1], ...match[2].split(' ')])
      .filter(command => !/^\d+\.\d/.test(command.at(-1)));
  });
  const drawio = docsScripts.find(file => file.includes('drawio'));
  for (const name of ['xml-reference', 'style-reference', 'mermaid-reference', 'SKILL', 'mxfile.xsd']) commands.push([drawio, 'drawio', name]);
  const agents = docsScripts.find(file => file.includes('agent-cli'));
  commands.push([agents, 'orca', 'plugin-authoring'], [agents, 'grok', '07-mcp-servers'], [agents, 'claude-plugins', 'manifest-reference']);
  const blender = docsScripts.find(file => file.includes('blender'));
  commands.push([blender, 'arjun988', 'reference-image-match'], [blender, 'redraw', 'photo-workflow']);
  // 每个固定提交的来源都要至少试过一次
  const sources = docsScripts.flatMap(file => [...readFileSync(file, 'utf8').matchAll(/^ {4}([\w-]+)[^)\n]*\)[^\n]*\n\s+repo=\S+\n\s+ref=\w{40}/gm)].map(match => match[1]));
  assert.deepEqual([...new Set(commands.map(command => command[1]))].sort(), sources.sort());
  for (const [script, source, ...names] of commands) {
    const { status, stdout, text } = run('sh', [script.split(path.sep).join('/'), source, ...names]);
    assert.equal(status, 0, `${source} ${names}\n${text}`);
    assert.ok(stdout.split('\n').length > 5 * names.length, `${source} ${names} 没有打印原文`);
    assert.doesNotMatch(text, /没有同名页面/);
  }
});

test('drawio 结构检查依赖官方 Schema，不误报也不漏报', { skip: !checkedOut && '需要检出官方子模块' }, t => {
  const { work, run, env } = docsFixture(t, urls);
  const has = command => spawnSync('sh', ['-c', command]).status === 0;
  const python = ['python3', 'python'].some(name => has(`${name} -c 'import sys; sys.exit(sys.version_info[0] < 3)'`));
  const schema = has('command -v xmllint');
  const model = '<mxGraphModel adaptiveColors="auto"><root><mxCell id="0"/><mxCell id="1" parent="0"/>' +
    ['a', 'b'].map((id, i) => `<mxCell id="${id}" value="节点" style="html=1;" vertex="1" parent="1"><mxGeometry x="40" y="${i * 120}" width="140" height="60" as="geometry"/></mxCell>`).join('') +
    '<mxCell id="e" style="html=1;" edge="1" source="a" target="b" parent="1"><mxGeometry relative="1" as="geometry"/></mxCell></root></mxGraphModel>';
  const file = body => `<mxfile><diagram name="一">${body}</diagram></mxfile>`;
  const packed = body => file(deflateRawSync(encodeURIComponent(body)).toString('base64'));
  const script = path.join(root, 'skills/drawio/scripts/check.sh').split(path.sep).join('/');
  const check = body => {
    writeFileSync(path.join(work, '图 1.drawio'), body);
    return run('sh', [script, '图 1.drawio']);
  };
  for (const body of [file(model), model, '<?xml version="1.0"?>\n' + model, packed(model)]) {
    const { status, text } = check(body);
    assert.equal(status, python && schema ? 0 : 3, text);
    assert.equal(/缺 python3/.test(text), !python, text);
    assert.equal(/缺 xmllint/.test(text), !schema, text);
  }
  for (const [available, from, to, message] of [[python, 'target="b"', 'target="z"', /target 不存在：z/], [python, ' target="b"', '', /没有 target/],
    [python, 'id="b"', 'id="a"', /编号重复：a/], [python, 'vertex="1" parent="1"', 'vertex="1"', /没有 parent/], [schema, 'as="geometry"', 'as="geometry" wrong="1"', /wrong/]]) {
    if (!available) continue;
    for (const wrap of [body => body, file, ...(python ? [packed] : [])]) {
      const { status, text } = check(wrap(model.replace(from, to)));
      assert.equal(status, 1, text);
      assert.match(text, message);
      assert.doesNotMatch(text, /检查通过/);
    }
  }
  if (!schema) return;
  env.XDG_CACHE_HOME += '-空';
  env.GIT_CONFIG_GLOBAL += '-无';
  const { status, text } = check(model);
  assert.equal(status, 1, text);
  assert.match(text, /没有取到官方 Schema/);
});
