import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const root = fileURLToPath(new URL('../../', import.meta.url));
const json = file => JSON.parse(readFileSync(path.join(root, file), 'utf8'));

function portableManifest() {
  return json('plugin.json');
}

test('Hermes 从 portable 安装包发现 xjb-code HTTP 服务，沿用公共名称和默认地址', () => {
  const manifest = portableManifest();
  const shared = json('agents.public.json');
  shared.version = shared.version.slice(1); // 各宿主清单不带 v
  assert.equal(manifest.$schema, 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json');
  assert.deepEqual(Object.keys(manifest).sort(), ['$schema', 'author', 'description', 'extensions', 'name', 'repository', 'version']);
  const fields = manifest.extensions['com.nousresearch.hermes'].config_schema;
  assert.deepEqual(Object.keys(fields), ['mcp_url', 'mcp_api_key']);
  assert.equal(fields.mcp_url.env, 'XJB_CODING_HERMES_MCP_URL');
  assert.equal(fields.mcp_api_key.env, 'XJB_CODING_HERMES_MCP_API_KEY');
  for (const field of Object.values(fields)) assert.equal(field.type, 'secret');
  assert.equal(manifest.name, shared.name);
  assert.equal(manifest.version, shared.version);
  assert.ok(manifest.description.trim());
  assert.equal(manifest.author.name, shared.author);
  assert.deepEqual(Object.keys(manifest.author), ['name']);
  assert.equal(manifest.repository, shared.repository);
  const text = readFileSync(path.join(root, 'plugin.json'), 'utf8');
  assert.match(text, /^  "name": "[^"]*",$/m);
  assert.match(text, /^  "version": "[^"]*",$/m);
  assert.match(text, /^  "author": \{ "name": "[^"]*" \},$/m);
  assert.match(text, /^  "repository": "[^"]*"$/m);
  for (const file of ['plugin.yaml', 'plugin.yml', '__init__.py']) {
    assert.equal(existsSync(path.join(root, file)), false, file);
  }
  assert.deepEqual(json('mcp.json'), {
    $schema: 'https://agent-plugins.org/schemas/1.0.0/mcp.schema.json',
    mcpServers: { 'xjb-code': { type: 'streamable-http', url: shared.mcpDefaultUrl } },
  });
});

test('直属 Skills 的 metadata 保持扁平字符串，不能因 Hermes 对象而被 portable loader 跳过', () => {
  const skills = readdirSync(path.join(root, 'skills'), { withFileTypes: true })
    .filter(entry => entry.isDirectory() && existsSync(path.join(root, 'skills', entry.name, 'SKILL.md')));
  assert.ok(skills.length > 0);
  for (const { name } of skills) {
    const text = readFileSync(path.join(root, 'skills', name, 'SKILL.md'), 'utf8');
    const frontmatter = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1];
    assert.ok(frontmatter, name);
    assert.match(frontmatter, new RegExp(`^name: ${name}$`, 'm'), name);
    const metadata = frontmatter.match(/^metadata:\s*\n((?:[ \t]+[^\n]*\n?)*)/m)?.[1];
    if (!metadata) continue;
    // This repo uses JSON-quoted YAML strings; the real host loader is also exercised separately.
    for (const line of metadata.trimEnd().split('\n')) {
      if (!line.trim() || line.trimStart().startsWith('#')) continue;
      const field = line.match(/^  [A-Za-z0-9_-]+: ("(?:[^"\\]|\\.)*")\s*$/);
      assert.ok(field, `${name}: metadata must contain only flat, quoted strings: ${line}`);
      assert.equal(typeof JSON.parse(field[1]), 'string', name);
    }
  }
});

test('公共字段同步更新各宿主清单和 Grok Build 市场，重复同步不改变产物', () => {
  portableManifest();
  const parent = path.join(root, 'tmp');
  mkdirSync(parent, { recursive: true });
  const work = mkdtempSync(path.join(parent, 'hermes-sync-'));
  try {
    const files = [
      'agents.public.json', 'plugin.json', 'mcp.json', 'scripts/sync_public_infos.sh',
      '.claude-plugin/plugin.json', '.codex-plugin/plugin.json', '.cursor-plugin/plugin.json',
      '.cursor-plugin/marketplace.json', '.mcp.cursor.json',
      '.grok-plugin/marketplace.json', 'skills/.grok-plugin/plugin.json', 'skills/.claude-plugin/plugin.json',
      'skills/orca-plugin.json', 'skills/orca-mcp-import.json', '.claude-plugin/marketplace.json',
      '.mcp.claude.json', '.mcp.codex.json', 'skills/xjb-coding/SKILL.md',
      'skills/xjb-coding/.auto_coding/start_coding.md',
    ];
    for (const file of files) cpSync(path.join(root, file), path.join(work, file), { recursive: true });
    const shared = JSON.parse(readFileSync(path.join(work, 'agents.public.json'), 'utf8'));
    shared.name = 'portable-sync-fixture';
    shared.version = '9.8.7';
    shared.mcpDefaultUrl = 'http://127.0.0.1:19100/';
    shared.author = 'Fixture Maintainer';
    shared.repository = 'https://example.com/fixture';
    writeFileSync(path.join(work, 'agents.public.json'), `${JSON.stringify({ ...shared, version: 'v' + shared.version }, null, 2)}\n`);
    for (let iteration = 0; iteration < 2; iteration++) {
      const run = spawnSync('bash', ['scripts/sync_public_infos.sh'], { cwd: work, encoding: 'utf8' });
      assert.equal(run.status, 0, run.stdout + run.stderr);
      const manifest = JSON.parse(readFileSync(path.join(work, 'plugin.json'), 'utf8'));
      assert.equal(manifest.name, shared.name);
      assert.equal(manifest.version, shared.version);
      assert.equal(manifest.author.name, shared.author);
      assert.equal(manifest.repository, shared.repository);
      for (const file of ['mcp.json', '.mcp.codex.json']) {
        const { mcpServers } = JSON.parse(readFileSync(path.join(work, file), 'utf8'));
        assert.equal(mcpServers['xjb-code'].url, shared.mcpDefaultUrl);
      }
      const orca = JSON.parse(readFileSync(path.join(work, 'skills/orca-plugin.json'), 'utf8'));
      assert.equal(orca.id, shared.name);
      assert.equal(orca.version, shared.version);
      const codex = JSON.parse(readFileSync(path.join(work, '.codex-plugin/plugin.json'), 'utf8'));
      assert.equal(codex.name, shared.name);
      assert.equal(codex.version, shared.version);
      assert.ok(readFileSync(path.join(work, 'skills/xjb-coding/SKILL.md'), 'utf8').split(/\r?\n/).includes(`version: ${shared.version}`));
      assert.ok(readFileSync(path.join(work, 'skills/xjb-coding/.auto_coding/start_coding.md'), 'utf8').includes(`**版本**：v${shared.version} `));
      assert.equal(orca.contributes.mcpServers.find(entry => entry.name === 'xjb-code').url, shared.mcpDefaultUrl);
      const orcaImport = JSON.parse(readFileSync(path.join(work, 'skills/orca-mcp-import.json'), 'utf8'));
      assert.equal(orcaImport.mcpServers['xjb-code-personal'].url, shared.mcpDefaultUrl);
      const grokMarket = JSON.parse(readFileSync(path.join(work, '.grok-plugin/marketplace.json'), 'utf8'));
      const grok = JSON.parse(readFileSync(path.join(work, 'skills/.grok-plugin/plugin.json'), 'utf8'));
      assert.equal(grok.name, shared.name);
      assert.equal(grokMarket.plugins.find(entry => entry.source === './skills').name, grok.name);
      assert.equal(grokMarket.owner.name, shared.author);
      assert.equal(grok.version, shared.version);
      assert.equal(grok.author.name, shared.author);
      assert.equal(grok.skills, './');
      assert.deepEqual(grok.mcpServers['xjb-code'], { type: 'http', url: shared.mcpDefaultUrl });
      const desktopMarket = JSON.parse(readFileSync(path.join(work, '.cursor-plugin/marketplace.json'), 'utf8'));
      assert.equal(desktopMarket.name, 'xjb-coding-cursor-marketplace');
      assert.equal(desktopMarket.plugins.length, 1);
      const desktopRoot = path.resolve(work, desktopMarket.plugins[0].source);
      assert.equal(desktopRoot, work);
      const desktop = JSON.parse(readFileSync(path.join(desktopRoot, '.cursor-plugin/plugin.json'), 'utf8'));
      assert.equal(desktop.name, shared.name);
      assert.equal(desktopMarket.plugins[0].name, desktop.name);
      assert.equal(desktopMarket.owner.name, shared.author);
      assert.equal(desktop.author.name, shared.author);
      assert.equal(desktop.version, shared.version);
      assert.equal(desktop.repository, shared.repository);
      assert.equal(path.resolve(root, desktop.skills), path.resolve(root, './skills', grok.skills));
      assert.equal(path.resolve(root, desktop.rules), path.join(root, 'skills/xjb-coding/cursor_rule.mdc'));
      assert.ok(existsSync(path.resolve(root, desktop.rules)));
      assert.equal(desktop.mcpServers, './.mcp.cursor.json');
      assert.equal(desktop.variables.properties.XJB_CODE_MCP_URL.default, shared.mcpDefaultUrl);
      assert.equal(desktop.variables.properties.XJB_CODE_API_KEY.type, 'string');
      assert.equal(desktop.variables.properties.XJB_CODE_API_KEY.default, undefined);
      assert.deepEqual(desktop.variables.required ?? [], []);
      const desktopMcp = JSON.parse(readFileSync(path.join(desktopRoot, desktop.mcpServers), 'utf8'));
      assert.equal(desktopMcp.mcpServers['xjb-code'].url, '${XJB_CODE_MCP_URL}');
      assert.equal(desktopMcp.mcpServers['xjb-code'].headers.Authorization, 'Bearer ${XJB_CODE_API_KEY:-}');
      const market = JSON.parse(readFileSync(path.join(work, '.claude-plugin/marketplace.json'), 'utf8'));
      const claudePlugin = JSON.parse(readFileSync(path.join(work, '.claude-plugin/plugin.json'), 'utf8'));
      assert.equal(claudePlugin.name, shared.name);
      const magpie = JSON.parse(readFileSync(path.join(work, 'skills/.claude-plugin/plugin.json'), 'utf8'));
      assert.deepEqual(magpie, { name: shared.name, version: shared.version, skills: './' });
      assert.deepEqual(market.plugins, [{ name: 'xjb-coding', source: './' }]);
      assert.equal(market.plugins[0].source, './');
      const claudeMcp = JSON.parse(readFileSync(path.join(work, '.mcp.claude.json'), 'utf8'));
      assert.equal(claudeMcp.mcpServers['xjb-code'].url, '${user_config.mcp_url}');
    }
    const snapshot = files.map(file => readFileSync(path.join(work, file), 'utf8'));
    const run = spawnSync('bash', ['scripts/sync_public_infos.sh'], { cwd: work, encoding: 'utf8' });
    assert.equal(run.status, 0, run.stdout + run.stderr);
    assert.deepEqual(files.map(file => readFileSync(path.join(work, file), 'utf8')), snapshot);
    assert.equal(Object.hasOwn(JSON.parse(readFileSync(path.join(work, '.claude-plugin/plugin.json'), 'utf8')), 'version'), false);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
});

test('Hermes 准备私有连接时保留已有配置，缺字段、读失败和锁竞争均不写入', () => {
  const parent = path.join(root, 'tmp');
  mkdirSync(parent, { recursive: true });
  const work = mkdtempSync(path.join(parent, 'hermes-prepare-'));
  const native = path.join(work, 'mcp_servers.xjb-code');
  const prepare = (preamble = '') => spawnSync('sh', ['-c',
    `PATH="$PWD/bin:$PATH"; export PATH; ${preamble} sh ./prepare.sh`],
    { cwd: work, encoding: 'utf8' });
  try {
    mkdirSync(path.join(work, 'bin'));
    cpSync(path.join(root, 'skills/xjb-coding/scripts/prepare-hermes-mcp.sh'), path.join(work, 'prepare.sh'));
    writeFileSync(path.join(work, 'bin', 'hermes'), `#!/bin/sh
set -eu
[ "$1" = config ]
case "$2" in
  path) printf '%s/config.yaml\\n' "$PWD" ;;
  get)
    if [ -f reject ] && [ "$3" = "$(cat reject)" ]; then echo 'profile unreadable' >&2; exit 1; fi
    if [ ! -f "$3" ]; then echo "Config key not set: $3" >&2; exit 1; fi
    if [ "$#" -eq 4 ] && [ "$4" = --json ]; then printf '"%s"' "$(cat "$3")"; else cat "$3"; fi ;;
  set) [ "$3" = mcp_servers.xjb-code ]; printf '%s' "$4" > "$3" ;;
  *) exit 2 ;;
esac
`, { mode: 0o755 });
    assert.equal(prepare().status, 0);
    writeFileSync(path.join(work, 'XJB_CODING_HERMES_MCP_URL'), 'http://127.0.0.1:12345/');
    assert.equal(prepare().status, 0);
    assert.equal(existsSync(native), false);

    writeFileSync(path.join(work, 'reject'), 'XJB_CODING_HERMES_MCP_API_KEY');
    assert.notEqual(prepare().status, 0);
    assert.equal(existsSync(native), false);
    rmSync(path.join(work, 'reject'));
    writeFileSync(path.join(work, 'XJB_CODING_HERMES_MCP_API_KEY'), '');
    assert.equal(prepare().status, 0);
    assert.equal(existsSync(native), false);
    const token = 'test-value-only-in-profile';
    writeFileSync(path.join(work, 'XJB_CODING_HERMES_MCP_API_KEY'), token);
    const busy = prepare(`lock="$PWD/config.yaml.xjb-coding-setup.lock"
if command -v flock >/dev/null 2>&1; then exec 8>>"$lock"; flock -n 8 || exit 2
elif command -v lockf >/dev/null 2>&1; then exec 8>>"$lock"; lockf -s -t 0 8 || exit 2
else mkdir "$lock.d" || exit 2; trap 'rmdir "$lock.d"' 0
fi
`);
    assert.equal(busy.status, 1);
    assert.equal(existsSync(native), false);

    const ready = prepare();
    assert.equal(ready.status, 0, ready.stderr);
    assert.equal((ready.stdout + ready.stderr).includes(token), false);
    assert.deepEqual(JSON.parse(readFileSync(native, 'utf8')), {
      url: '${XJB_CODING_HERMES_MCP_URL}',
      headers: { Authorization: 'Bearer ${XJB_CODING_HERMES_MCP_API_KEY}' },
      strict_redirect_headers: true,
    });
    const owned = JSON.stringify({ url: 'http://127.0.0.1:11001/old', enabled: false });
    writeFileSync(native, owned);
    assert.equal(prepare().status, 0);
    assert.equal(readFileSync(native, 'utf8'), owned);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
});
