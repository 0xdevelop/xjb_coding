import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import assert from 'node:assert/strict';
import { releaseDetect, releaseValidate } from './project.mjs';

const [, , file, dest] = process.argv;
if (file === '--detect') {
  console.log(JSON.stringify(releaseDetect(dest || '.'), null, 2));
  process.exit(0);
}
assert(file && dest, 'node render.mjs <release.json> <new-directory>');
const config = {requeueAttempts:0, ...JSON.parse(readFileSync(file, 'utf8'))};
const { branch, remote, versionFile, versionKey, check, steps, sdkWorkflow, setup, modes, asset, targets, keep, requeueAttempts } = config;
function releaseKeys(obj, keys) {
  assert.deepEqual(Object.keys(obj).sort(), keys.split(' ').sort(), '请按清单核对变量');
}
releaseKeys(config, 'branch remote versionFile versionKey check steps sdkWorkflow setup modes asset targets keep requeueAttempts');
const word = /^[A-Za-z0-9_][A-Za-z0-9_.-]*$/;
const safePath = p => typeof p === 'string' && p.split('/').every(s => /^\.?[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(s));
for (const p of [versionFile, check]) assert(safePath(p), '路径必须相对仓根 ' + p);
releaseKeys(steps, sdkWorkflow ? 'sdk commit pin prebuild build verify' : 'prebuild build verify');
for (const [role, cmd] of Object.entries(steps)) {
  if (role === 'verify' && cmd === '') continue;
  const [script, ...args] = cmd.split(' ');
  assert(safePath(script) && args.every(a => /^[-A-Za-z0-9_.]+$/.test(a)), '请使用仓内脚本和固定参数 ' + role);
}
assert(safePath(branch) && !/[.][.]|\.lock$|^\.|\.$/.test(branch));
assert(typeof remote === 'string' && word.test(remote) && typeof versionKey === 'string' && (!versionKey || /^[A-Za-z_]\w*$/.test(versionKey)));
assert(sdkWorkflow === '' || (/^[A-Za-z0-9_-]+\.yml$/.test(sdkWorkflow) && !/^release\.yml$/i.test(sdkWorkflow)));
assert(requeueAttempts === 0 || (Number.isSafeInteger(requeueAttempts) && requeueAttempts >= 2 && requeueAttempts <= 40));
assert(!requeueAttempts || !/^requeue\.yml$/i.test(sdkWorkflow), 'SDK 和重排工作流同名');
assert(Number.isSafeInteger(keep) && (keep === 0 || keep >= 2));
assert(['["release"]','["release","test"]'].includes(JSON.stringify(modes)));
assert(asset.split('/').at(-1).includes('{version}'));
assert(targets.length && targets.length <= 256);
const files = new Set(), platforms = new Set();
const matrix = targets.map(t => {
  releaseKeys(t, 'os arch runner selfHosted ext');
  for (const s of [t.os,t.arch,t.runner,t.ext,...t.selfHosted]) assert(typeof s === 'string' && word.test(s));
  if (!steps.verify) assert(t.ext==='zip', '非 ZIP 需要填写 steps.verify');
  assert(Array.isArray(t.selfHosted) && (!t.selfHosted.length || t.selfHosted[0] === 'self-hosted'));
  for (const mode of modes) {
    const path = asset.replaceAll('{os}',t.os).replaceAll('{arch}',t.arch)
      .replaceAll('{ext}',t.ext).replaceAll('{mode}',mode);
    assert(safePath(path.replaceAll('{version}', 'v0.0.1')), '无效产物变量或路径 ' + path);
    const name = path.split('/').at(-1);
    assert(!files.has(name), '重名产物 ' + name);
    files.add(name);
  }
  const target = t.os+'-'+t.arch;
  assert(!platforms.has(target), '重复平台 ' + target);
  platforms.add(target);
  return `          - os: ${t.os}
            arch: ${t.arch}
            runner: ${t.runner}
            ext: ${t.ext}` + (t.selfHosted.length ? '\n            selfHosted: [' + t.selfHosted.join(', ') + ']' : '');
}).join('\n');
const actions = setup.map(a => {
  releaseKeys(a, 'uses with');
  assert(/^[\w.-]+\/[\w.-]+@[\w.-]+$/.test(a.uses));
  for (const [k,v] of Object.entries(a.with)) {
    assert(word.test(k) && typeof v === 'string' && !v.includes('$'+'{{'));
  }
  return '      - uses: ' + a.uses + '\n        with: ' + JSON.stringify(a.with) + '\n';
}).join('');
const read = name => readFileSync(new URL(name, import.meta.url),'utf8');
const defs = {
  BRANCH: branch, REMOTE: remote, VERSION_FILE: versionFile, VERSION_KEY: versionKey, CHECK: check, PREBUILD: steps.prebuild,
  SDK_BUILD: steps.sdk, SDK_COMMIT: steps.commit,
  PIN_STEP: sdkWorkflow ? `git diff --quiet "$sha" "$head" -- "${steps.pin.split(' ')[0]}" "$config" .github/release.sh git_tag.sh
            git checkout -q --detach "$head"
            bash ${steps.pin} "$base" "$head"
            sha=$head` : '[[ $sha == "$head" ]] || exit 1',
  VERIFY: steps.verify ? 'bash ' + steps.verify + ' "$mode" "$path"' : 'unzip -tq "$path"',
  SDK: !!sdkWorkflow, KEEP: keep, REQUEUE_ATTEMPTS: requeueAttempts, SETUP: actions, PIN_SETUP: sdkWorkflow ? actions : '',
  FILES: [...files].map(f => '"' + f.replaceAll('{version}','${version}') + '"').join('\n    '),
  PATTERN: asset.replace(/\{(\w+)\}/g, (_, key) => '${' + ({os:'TARGET_OS',arch:'TARGET_ARCH',ext:'TARGET_EXT'}[key] || key) + '}'),
  MATRIX: `    strategy:
      fail-fast: false
      matrix:
        include:
${matrix}
    runs-on: ` + (targets.some(t => t.selfHosted.length)
    ? "${{ (vars.USE_SELF_HOSTED == 'true' || (matrix.os == 'darwin' && vars.USE_SELF_HOSTED_MAC == 'true')) && matrix.selfHosted || matrix.runner }}"
    : '${{ matrix.runner }}') + `
    env:
      TARGET_OS: ` + '${{ matrix.os }}\n      TARGET_ARCH: ${{ matrix.arch }}\n      TARGET_EXT: ${{ matrix.ext }}',
  BUILD_STEPS: modes.map(mode => `      - name: Build ${mode}
        if: env.OPERATION == 'full' || env.OPERATION == 'verify' || env.OPERATION == '${mode}'
        run: bash ${steps.build} ${mode}
`).join(''),
  SDK_JOB: sdkWorkflow ? `  PreBuild:
    if: >-
      github.ref == 'refs/heads/${branch}' &&
      (startsWith(github.event.head_commit.message, 'Prepare release v') ||
       startsWith(github.event.head_commit.message, 'Release:--: v') ||
       inputs.operation == 'full' || inputs.operation == 'prebuild')
    permissions:
      contents: write
    uses: ./.github/workflows/${sdkWorkflow}
    with:
      operation: ` + "${{ inputs.operation || 'full' }}\n\n" : '',
  NEEDS: sdkWorkflow ? '    needs: PreBuild\n' : '',
  PRECONDITION: sdkWorkflow ? `!cancelled() && inputs.operation != 'prebuild' &&
      (needs.PreBuild.result == 'success' ||
       (needs.PreBuild.result == 'skipped' && inputs.operation && inputs.operation != 'full')) &&
      ` : '',
  CLEANUP: keep ? ', cleanup' : '', CLEANUP_FUNCTION: keep ? read('cleanup.sh') : '',
  DRAFT_PERMISSION: keep ? '' : '      actions: read\n',
  CLEANUP_JOB: keep ? read('cleanup.yml') : `      - name: Remove superseded workflow drafts
        if: env.OPERATION == 'full'
        continue-on-error: true
        env:
          GH_TOKEN: \${{ github.token }}
          TARGET_SHA: \${{ needs.Prepare.outputs.sha }}
        run: bash .github/release.sh cleanup`
};
const results = [['git_tag.sh','git_tag.sh'],['release.sh','.github/release.sh'],['release.yml','.github/workflows/release.yml']];
if (sdkWorkflow) results.push(['sdk.yml','.github/workflows/'+sdkWorkflow]);
if (requeueAttempts) results.push(['requeue.yml','.github/workflows/requeue.yml'],['requeue.sh','.github/scripts/requeue.sh']);
const dir = dirname(resolve(file));
releaseValidate(basename(dir) === '.github' ? dirname(dir) : process.cwd(), config, results.map(([,path]) => path));
const output = results.map(([name, path]) => {
  const vars = {...defs, MODES:modes.join(name.endsWith('.sh') ? ' ' : ', ')};
  const data = read(name).replace(/__([A-Z_]+)__/g, (token,key) => {
    assert(Object.hasOwn(vars,key), token);
    return vars[key];
  }).trimEnd() + '\n';
  assert(!/__([A-Z_]+)__/.test(data), '未替换变量 ' + path);
  return [join(dest,path), data];
});
mkdirSync(dest);
for (const [path,data] of output) {
  mkdirSync(dirname(path), {recursive:true});
  writeFileSync(path, data, {flag:'wx', mode:path.endsWith('.sh') ? 0o755 : 0o644});
}
