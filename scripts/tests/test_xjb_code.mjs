import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const skill = new URL('../../skills/xjb-coding/', import.meta.url);
const xjbCodeReadGuide = file => readFileSync(new URL(file, skill), 'utf8').replace(/\r\n/g, '\n');
const guide = xjbCodeReadGuide('references/mcp.md');
const section = guide.split('## 从工作台核对执行情况\n')[1]?.split('\n## ')[0] ?? '';
const examples = [...section.matchAll(/^\| [^|\n]+ \| \x60([\w.]+)\x60 \| \x60(\{[^\n]+\})\x60 \|$/gm)]
  .map(([, name, json]) => [name, JSON.parse(json)]);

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
