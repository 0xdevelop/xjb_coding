import { access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { assert, mockHost, mountWorker, test } from 'orca/testing';
import * as worker from './orca-worker.mjs';

test('聊天可显示随包的读取提示，无需终端或宿主权限', async () => {
  const host = mockHost({ capabilities: [] });
  const plugin = await mountWorker(worker, { host });
  try {
    const prompt = await plugin.command('xjb-coding.show');
    assert.equal(typeof prompt, 'string');
    const root = new URL('./', import.meta.url);
    assert.ok(String(prompt).includes(JSON.stringify(fileURLToPath(root))));
    assert.ok(String(prompt).includes('xjb-coding'));
    await access(new URL('xjb-coding/SKILL.md', root));
    await access(new URL('xjb-coding/.auto_coding/start_coding.md', root));
    assert.equal(host.calls.length, 0);
  } finally {
    await plugin.deactivate();
  }
});
