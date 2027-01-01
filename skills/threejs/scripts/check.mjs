// 核对代码里用到的 three 名字在项目所用的版本里是否存在。用法：node check.mjs 文件... [版本]
// 只核对名字和导入路径，查不了参数、用法和运行效果。
import {spawnSync} from 'node:child_process';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const stop = message => { console.error(message); process.exit(1); };
const read = file => readFileSync(file, 'utf8');
const files = process.argv.slice(2);
const given = /^r?\d[\d.]*$/.test(files.at(-1) ?? '') ? files.pop() : '';
if (!files.length) stop('用法：node check.mjs 文件... [版本]');

// 优先用传入的版本，其次是文件里 CDN 地址写的版本，最后是项目里安装的版本
const packages = new Map();
function download(version) {
  if (!packages.has(version)) {
    const docs = fileURLToPath(new URL('docs.sh', import.meta.url)).replaceAll('\\', '/');
    const run = spawnSync('sh', [docs, 'three-code', 'package.json', version], {encoding: 'utf8'});
    if (run.status !== 0) stop(`取不到 three ${version} 的源码包，没有检查\n${run.stderr ?? run.error}`);
    packages.set(version, path.dirname(run.stdout.split('\n')[0]));
  }
  return packages.get(version);
}
function packageFor(file, text) {
  if (given) return download(given);
  const cdn = new Set([...text.matchAll(/\bthree@(\d[\d.]*\d)/g)].map(match => match[1]));
  if (cdn.size > 1) stop(`${file} 里有多个 three 版本：${[...cdn].join('、')}`);
  if (cdn.size) return download([...cdn][0]);
  for (let at = path.dirname(path.resolve(file)); ; at = path.dirname(at)) {
    if (existsSync(path.join(at, 'node_modules/three/package.json'))) return path.join(at, 'node_modules/three');
    if (at === path.dirname(at)) stop(`${file}：没有找到安装的 three，请在命令最后写上版本，例如 0.170.0`);
  }
}

// 导入路径对应的文件，按 package.json 的 exports 查，早期版本没有 exports
function entry(root, spec) {
  const {exports, module, main} = JSON.parse(read(path.join(root, 'package.json')));
  const sub = spec.replace(/^three/, '.');
  const pick = target => typeof target === 'object' && target ? pick(target.import ?? target.module ?? target.default) : target;
  let target = exports ? pick(exports[sub]) : sub === '.' ? module ?? main : sub;
  for (const key of Object.keys(exports ?? {})) {
    if (!target && key.endsWith('*') && sub.startsWith(key.slice(0, -1))) target = pick(exports[key])?.replace('*', sub.slice(key.length - 1));
  }
  const file = target && path.join(root, target);
  return file && /\.m?js$/.test(file) && existsSync(file) ? file : undefined;
}
// 文件导出的全部名字，包含 export * 转出的
function exported(file) {
  const text = read(file);
  const names = new Set();
  for (const [, list] of text.matchAll(/\bexport\s*\{([^}]*)\}/g)) for (const item of list.split(',')) names.add(item.trim().split(/\s+/).at(-1));
  for (const [, name] of text.matchAll(/\bexport\s+(?:default\s+)?(?:async\s+)?(?:class|function\s*\*?|const|let|var)\s+([\w$]+)/g)) names.add(name);
  for (const [, name] of text.matchAll(/\bexport\s*\*\s*as\s+([\w$]+)/g)) names.add(name);
  if (/\bexport\s+default\b/.test(text)) names.add('default');
  for (const [, from] of text.matchAll(/\bexport\s*\*\s*from\s*['"]([^'"]+)['"]/g)) for (const name of exported(path.join(path.dirname(file), from))) names.add(name);
  return names;
}
// TypeScript 的类型只在 @types/three 里声明
function isType(root, name) {
  const types = path.join(root, '../@types/three');
  return existsSync(types) && readdirSync(types, {recursive: true}).some(file => file.endsWith('.d.ts') &&
    new RegExp(`\\b(?:type|interface)\\s+${name.replaceAll('$', '\\$')}\\b`).test(read(path.join(types, file))));
}

const bad = [];
let checked = 0;
for (const file of files) {
  if (!existsSync(file)) stop(`没有这个文件：${file}`);
  // 去掉注释，字符串原样保留
  const text = read(file).replace(/("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\/[^\n]*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, (_, string) => string ?? ' ');
  const spec = `['"]((?:https?:[^'"]*/)?three(?:@[\\d.]+)?(?:/[^'"]*)?)['"]`;
  const found = [
    ...text.matchAll(new RegExp(`\\b(?:import|export)\\b(?!\\s+type\\b(?!\\s+from))\\s*([\\w$*{}\\s,]+?)\\s*from\\s*${spec}`, 'g')),
    ...text.matchAll(new RegExp(`\\b(?:const|let|var)\\s+([\\w$]+|\\{[^}]*\\})\\s*=\\s*(?:await\\s+import|require)\\s*\\(\\s*${spec}`, 'g')),
  ].map(([all, clause, from]) => ({from: from.replace(/^https?:.*?\/(?=three(?:@|\/|$))/, '').replace(/@[\d.]+/, ''), clause, whole: !/^(im|ex)port/.test(all)}));
  // 用 <script> 直接加载时没有导入语句，THREE 是全局的
  if (!found.length && /\bTHREE\.\w/.test(text)) found.push({from: 'three', clause: '* as THREE'});
  if (!found.length) continue;
  const root = packageFor(file, text);
  const version = JSON.parse(read(path.join(root, 'package.json'))).version;
  for (const {from, clause, whole} of found) {
    const target = /^three\/(build|examples)\//.test(from) && existsSync(path.join(root, from.slice(6))) ? path.join(root, from.slice(6)) : entry(root, from);
    if (!target) { bad.push(`${file}：three ${version} 里没有 '${from}'`); continue; }
    const named = (clause.match(/\{([^}]*)\}/)?.[1] ?? '').split(',').map(item => item.trim()).filter(item => item && !item.startsWith('type '));
    const used = new Set(named.map(item => item.split(/\s+as\s+|\s*:\s*|\s*=\s*/)[0]));
    const space = clause.match(/\*\s*as\s+([\w$]+)/)?.[1] ?? (whole ? clause.match(/^[\w$]+$/)?.[0] : undefined);
    if (space) for (const [, name] of text.matchAll(new RegExp(`(?<![\\w$.])${space.replaceAll('$', '\\$')}\\s*\\??\\.\\s*([\\w$]+)`, 'g'))) used.add(name);
    else if (/^[\w$]+/.test(clause)) used.add('default');
    const names = exported(target);
    for (const name of used) {
      checked++;
      if (!names.has(name) && !(/\.(ts|tsx|mts|vue|svelte)$/.test(file) && isType(root, name))) bad.push(`${file}：three ${version} 的 '${from}' 里没有 ${name}`);
    }
  }
}
if (bad.length) stop(`${[...new Set(bad)].join('\n')}\n不通过。TypeScript 里只用作类型的名字，要装了 @types/three 才能核对`);
if (!checked) stop('这些文件里没有找到从 three 导入的名字，没有检查');
console.log(`名字检查通过，共 ${checked} 个。参数和运行效果没有检查`);
