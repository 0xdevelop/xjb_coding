import { readFile, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

async function orcaSkillPrompt() {
  const root = fileURLToPath(new URL('./', import.meta.url));
  const skills = [];
  for (const entry of await readdir(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    try {
      if ((await stat(join(root, entry.name, 'SKILL.md'))).isFile()) skills.push(entry.name);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  skills.sort();
  if (!skills.includes('xjb-coding')) throw new Error('Orca 安装包缺少 xjb-coding/SKILL.md。');
  const text = `本机 Orca 插件的 Skills 目录为 ${JSON.stringify(root)}，包含 ${skills.join('、')}。` +
    '请先读与任务匹配的 SKILL.md，按其入口读取本版随包资料或固定上游提交的具体文件，遵守当前会话的授权和项目约定。';
  return { text, skills };
}

export default function activate(orca) {
  orca.commands.register('xjb-coding.show', async () => (await orcaSkillPrompt()).text);
  orca.commands.register('xjb-coding.mcp-template', async () =>
    (await readFile(new URL('./orca-mcp-import.json', import.meta.url), 'utf8')).trimEnd()
  );
  orca.commands.register('xjb-coding.load', async () => {
    const context = await orca.host.call('workspace.readContext', {});
    if (!context || context.terminals.length !== 1) {
      throw new Error('未确定唯一目标终端。可使用「显示 Skills 读取提示」。');
    }

    const { text, skills } = await orcaSkillPrompt();
    if (/[\x00-\x1f\x7f-\x9f\u2028\u2029]/u.test(text)) throw new Error('读取提示含控制字符，无法填入终端。');
    if (text.length > 4096) throw new Error('Skill 加载提示超出 Orca 终端输入限制。');

    const result = await orca.host.call('terminal.sendText', {
      terminalId: context.terminals[0].id,
      text,
      enter: false,
    });
    if (!result.accepted) throw new Error('Orca 未接受输入草稿；请核对终端状态。');
    return { terminalId: context.terminals[0].id, skills };
  });
}
