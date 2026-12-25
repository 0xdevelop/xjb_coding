import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const skill = new URL('../../skills/xjb-coding/', import.meta.url);
const xjbCodeReadGuide = file => readFileSync(new URL(file, skill), 'utf8').replace(/\r\n/g, '\n');
const guide = xjbCodeReadGuide('references/mcp.md');
const section = guide.split('## 从工作台核对执行情况\n')[1]?.split('\n## ')[0] ?? '';
const examples = [...section.matchAll(/^\| [^|\n]+ \| \x60([\w.]+)\x60 \| \x60(\{[^\n]+\})\x60 \|$/gm)]
  .map(([, name, json]) => [name, JSON.parse(json)]);

test('工作流入口和项目绑定说明都保留管理员授权边界', () => {
  for (const file of ['SKILL.md', '.auto_coding/start_coding.md', 'references/projects.md', 'references/mcp.md']) {
    const source = xjbCodeReadGuide(file);
    assert.match(source, /普通账号仅能(?:读取|查看)自己负责或获授权的项目/, file);
    assert.match(source, /平台管理员[^。\n]*(授权|管理成员|授予或撤销)/, file);
    assert.doesNotMatch(source, /公司项目[^。\n]*(所有账号可读|全员可读)|管理员也不例外|活跃所有者或有读取权限的管理员/, file);
  }
  const projects = xjbCodeReadGuide('references/projects.md');
  assert.ok(projects.includes('project.add_member') && projects.includes('project.remove_member'));
  assert.match(projects, /负责人不能转授权/);
  for (const source of [guide, xjbCodeReadGuide('SKILL.md'), xjbCodeReadGuide('.auto_coding/start_coding.md')]) {
    assert.match(source, /绑定 Google 验证器后[^。]*动态码/);
    assert.match(source, /平台管理员[^。]*登录 Dashboard/);
  }
  assert.doesNotMatch(guide, /mcpHidden/i);
});

test('工作台示例显式限定项目，区分任务引用、流程运行和调度轮次', () => {
  const tasks = examples.filter(([name]) => name === 'task.list').map(([, args]) => args);
  for (const [name, args] of examples) {
    assert.match(name, /\.(list|runs)$/);
    assert.equal(args.project_id, 'PROJECT_ID', name);
    assert.ok(args.limit > 0 && args.offset === 0, name);
  }
  for (const name of ['requirement.list', 'artifact.list', 'runloop.list', 'runloop.runs']) {
    assert.ok(examples.some(([method]) => method === name), name);
  }
  assert.ok(tasks.some(a => a.reference_kind === 'requirement' && a.reference_id === 'REQUIREMENT_ID'));
  assert.ok(tasks.some(a => a.reference_kind === 'goal' && a.reference_id === 'JOB_ID'));
  assert.ok(tasks.some(a => a.workflow_run_id === 'WORKFLOW_RUN_ID' && a.include_relations === true));
  assert.ok(examples.some(([name, a]) => name === 'artifact.list' && a.workflow_run_id === 'WORKFLOW_RUN_ID'));
});

test('需求与断点模板和主引擎保留同一组协作标识', () => {
  const engine = xjbCodeReadGuide('.auto_coding/start_coding.md');
  for (const [file, fields] of [
    ['requirements/0_template.md', ['raw_content', 'refined_content', 'task.reference', 'requirement_id', 'job_id']],
    ['tasks/TRACKER.md', ['claim_id', 'workflow_run_id', 'job_id']],
  ]) {
    const template = xjbCodeReadGuide('.auto_coding/' + file);
    for (const field of fields) assert.ok(engine.includes(field) && template.includes(field), file + ' ' + field);
  }
});

// 显式传入目标服务版本的生成文件，避免从相邻目录猜测服务版本或在单仓测试时访问网络。
const indexPath = process.argv[2];
test('服务索引保留项目协作，隔离账号、运维和控制台操作', { skip: !indexPath && '未指定 xjb_docs/api_methods.md' }, () => {
  const index = readFileSync(indexPath, 'utf8');
  const names = new Set([...index.matchAll(/^## \d+\.\d+\. ([\w.]+)\r?$/gm)].map(match => match[1]));
  for (const name of ['auth.jwt_token.check', 'project.list', 'project.list_members', 'agent.create', 'session.restore',
    'task.lock', 'request.approval', 'skills.source_status', 'skills.get', 'skills.list', 'skills.route', 'skills.feedback', 'workflow.start']) {
    assert.ok(names.has(name), name);
  }
  for (const name of names) {
    assert.doesNotMatch(name, /^(?:auth\.(?!jwt_token\.check$)|user\.|weixin\.|method_stats\.|async_task\.)/);
    assert.doesNotMatch(name, /^(?:project\.(?:add_member|remove_member)|skills\.(?:sync|add|update|set_status)|request\.respond)$/);
  }
});

test('工作台只读示例符合所选服务版本的 MCP 入参', { skip: !indexPath && '未指定 xjb_docs/api_methods.md' }, () => {
  const index = readFileSync(indexPath, 'utf8').replace(/\r\n/g, '\n');
  const entries = index.split(/^## \d+\.\d+\. /m).slice(1);
  for (const [name, args] of examples) {
    const entry = entries.find(item => item.startsWith(name + '\n'));
    assert.ok(entry?.includes('MCP 已注册'), name);
    const json = entry.match(/JSON Schema[^\n]*\n+\x60{3}json\n([^]*?)\n\x60{3}/)?.[1];
    assert.ok(json, name);
    const { required = [], properties } = JSON.parse(json);
    for (const key of required) assert.ok(Object.hasOwn(args, key), name + ' requires ' + key);
    for (const [key, value] of Object.entries(args)) {
      const field = properties[key];
      const where = name + '.' + key;
      assert.ok(field && key !== 'jwt_token', where);
      if (field.type === 'integer') assert.ok(Number.isInteger(value), where);
      else assert.equal(typeof value, field.type, where);
      if (field.enum) assert.ok(field.enum.includes(value), where);
      if (field.minimum !== undefined) assert.ok(value >= field.minimum, where);
      if (field.maximum !== undefined) assert.ok(value <= field.maximum, where);
    }
  }
});
