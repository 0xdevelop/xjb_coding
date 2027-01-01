import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import activate from '../../skills/orca-worker.mjs';

function command(context, accepted = true) {
  const handlers = new Map();
  const calls = [];
  activate({
    commands: { register(id, fn) { handlers.set(id, fn); } },
    host: { async call(name, params) {
      calls.push({ name, params });
      return name === 'workspace.readContext' ? context : { accepted };
    } },
  });
  return { run: (id = 'xjb-coding.load') => handlers.get(id)(), calls };
}

test('加载安装包的同源 Skills，只写入明确终端且不自动提交', async () => {
  const adapter = command({ terminals: [{ id: 'selected-terminal' }] });
  const result = await adapter.run();
  const send = adapter.calls.find(call => call.name === 'terminal.sendText');
  assert.equal(send.params.terminalId, 'selected-terminal');
  assert.equal(send.params.enter, false);
  assert.doesNotMatch(send.params.text, /[\r\n]/);
  assert.ok(send.params.text.includes(JSON.stringify(fileURLToPath(new URL('../../skills/', import.meta.url)))));
  assert.ok(send.params.text.length <= 4096);
  assert.match(send.params.text, /固定上游提交/);
  assert.ok(result.skills.includes('xjb-coding'));
  for (const skill of result.skills) {
    await readFile(new URL(`../../skills/${skill}/SKILL.md`, import.meta.url), 'utf8');
    assert.ok(send.params.text.includes(skill));
  }
  assert.deepEqual(adapter.calls.map(call => call.name), ['workspace.readContext', 'terminal.sendText']);
});

for (const [label, context] of [
  ['没有工作区', null],
  ['没有终端', { terminals: [] }],
  ['多个终端', { terminals: [{ id: 'first' }, { id: 'second' }] }],
]) {
  test(`${label}时拒绝写入`, async () => {
    const adapter = command(context);
    await assert.rejects(adapter.run(), /唯一目标终端/);
    assert.deepEqual(adapter.calls.map(call => call.name), ['workspace.readContext']);
  });
}

test('终端拒绝时不声称加载成功', async () => {
  const adapter = command({ terminals: [{ id: 'selected-terminal' }] }, false);
  await assert.rejects(adapter.run(), /未接受输入草稿/);
});

test('Orca 根据发布清单自动注册 xjb-code，默认地址沿用公共配置', async () => {
  const manifest = JSON.parse(await readFile(new URL('../../skills/orca-plugin.json', import.meta.url), 'utf8'));
  const shared = JSON.parse(await readFile(new URL('../../agents.public.json', import.meta.url), 'utf8'));
  assert.equal(manifest.engines.orca, '>=1.4.276');
  assert.deepEqual(manifest.contributes.mcpServers, [
    { name: 'xjb-code', url: shared.mcpDefaultUrl },
  ]);
});

test('Orca 私有 MCP 导入命令显示随包模板，并保留公共条目和原终端', async () => {
  const adapter = command(null);
  const text = await adapter.run('xjb-coding.mcp-template');
  const shared = JSON.parse(await readFile(new URL('../../agents.public.json', import.meta.url), 'utf8'));
  const packaged = await readFile(new URL('../../skills/orca-mcp-import.json', import.meta.url), 'utf8');
  assert.equal(text, packaged.trimEnd());
  assert.deepEqual(JSON.parse(text).mcpServers, {
    'xjb-code-personal': {
      type: 'http',
      url: shared.mcpDefaultUrl,
      headers: { Authorization: 'Bearer <API_KEY>' },
    },
  });
  assert.deepEqual(adapter.calls, []);
});

test('旧版市场保留原入口，原生清单跟随公共版本，目录只记录已验证的发布', async () => {
  const json = async path => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
  const marketplace = await json('../../orca-marketplace.json');
  const manifest = await json('../../skills/orca-plugin.json');
  const shared = await json('../../agents.public.json');
  const catalog = await json('../../orca-catalog.json');
  const item = catalog.plugins.find(plugin => plugin.id === `${catalog.owner}.${shared.name}`);
  assert.equal(item.source.path, 'skills');
  assert.ok(item.releases.length > 0);
  assert.equal(new Set(item.releases.map(entry => entry.version)).size, item.releases.length);
  for (const entry of item.releases) {
    assert.match(entry.commit, /^[0-9a-f]{40}$/);
    assert.match(entry.contentHash, /^[0-9a-f]{64}$/);
  }
  assert.equal(marketplace.plugins[0].id, `${marketplace.owner}.${manifest.id}`);
  // v0.0.39 是最后使用根清单的版本。旧入口不能依赖已清理的版本标签。
  assert.equal(marketplace.plugins[0].source.ref, '74d679df16a4e994a563a3e09a93a2a13ffaa833');
  assert.equal(manifest.id, shared.name);
  assert.equal('v' + manifest.version, shared.version);
  await readFile(new URL(`../../skills/${manifest.main}`, import.meta.url), 'utf8');
  assert.deepEqual(await readFile(new URL('../../skills/LICENSE', import.meta.url)),
    await readFile(new URL('../../LICENSE', import.meta.url)));
  assert.deepEqual(manifest.capabilities.map(item => item.kind).sort(), ['terminal:send', 'workspace:read']);
});
