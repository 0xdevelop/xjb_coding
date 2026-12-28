import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync, realpathSync, statSync} from 'node:fs';
import {isAbsolute, join, relative, sep} from 'node:path';

function releasePath(root, file) {
  assert(file && !isAbsolute(file) && existsSync(join(root, file)), '缺少仓内路径 ' + file);
  const path = realpathSync(join(root, file));
  const rel = relative(root, path);
  assert(!isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + sep), '路径越出项目 ' + file);
  return path;
}

export function releaseDetect(dir) {
  const root = realpathSync(dir);
  const has = file => existsSync(join(root, file));
  const read = file => readFileSync(releasePath(root, file), 'utf8');
  const config = '.github/release.json', workflows = '.github/workflows';
  const files = has(workflows) ? readdirSync(releasePath(root, workflows))
    .filter(f => /\.ya?ml$/.test(f)).map(f => workflows + '/' + f) : [];
  const evidence = [config, 'git_tag.sh', 'build.sh', 'pre_build.sh', 'build_sdk.sh', 'go.mod', 'main.go', 'wails.json',
    'plugin.json', '.claude-plugin/plugin.json', '.github/release.sh', '.github/test_install_linux.sh',
    ...files].filter(has);
  const builds = files.map(read).filter(body => /build[ _-]+sdk\b/i.test(body));
  const sdk = builds.some(body => /commit[ _-]+sdk\b|git push\b/i.test(body));
  const source = (has('skills') && (has('plugin.json') || has('.claude-plugin/plugin.json'))) ||
    (has('.github/release.sh') && read('.github/release.sh').includes('/tarball/'));
  const binary = has('build.sh') || (has('go.mod') && (has('main.go') || has('wails.json')));
  let profile = 'unknown';
  if (has(config)) {
    const {sdkWorkflow} = JSON.parse(read(config));
    if (typeof sdkWorkflow === 'string' && (sdkWorkflow || !sdk) && !source) profile = sdkWorkflow ? 'gui.json' : 'cli.json';
  } else if (source && !sdk && !has('go.mod')) profile = 'source';
  else if (!source && sdk) profile = 'gui.json';
  else if (!source && !builds.length && !has('build_sdk.sh') && binary) profile = 'cli.json';
  return {profile, evidence};
}

export function releaseValidate(dir, config, outputs) {
  const root = realpathSync(dir);
  const {versionFile, versionKey, check, steps, setup} = config;
  const inputs = [versionFile, check, ...Object.values(steps).filter(Boolean).map(cmd => cmd.split(' ')[0])];
  for (const action of setup) {
    for (const [key, value] of Object.entries(action.with)) if (key.endsWith('-version-file')) inputs.push(value);
  }
  for (const file of new Set(inputs)) {
    const path = releasePath(root, file);
    const stat = statSync(path);
    assert(stat.isFile() && stat.size, '需要非空文件 ' + file);
    assert(!outputs.includes(file) && !outputs.includes(relative(root, path).split(sep).join('/')), '发布输出会覆盖输入 ' + file);
  }
  const lines = readFileSync(join(root, versionFile), 'utf8').replace(/\n$/, '').split('\n');
  const key = new RegExp('^\\s*(?:(?:const|var)\\s+)?(?:' + versionKey + '|"' + versionKey + '")\\s*[:=]\\s*"');
  const versions = versionKey ? lines.filter(line => key.test(line)).map(line => line.replace(key, '').match(/^([^"]*)"/)?.[1]) : lines;
  assert(versions.length === 1 && /^v?(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}$/.test(versions[0]),
    '需要唯一的 X.Y.Z 版本 ' + versionFile + ' ' + versionKey);
}
