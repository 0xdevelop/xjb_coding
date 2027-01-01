import assert from 'node:assert/strict';
import {execFile, spawnSync} from 'node:child_process';
import {copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import test from 'node:test';

const root = fileURLToPath(new URL('../../', import.meta.url));
const kit = path.join(root, 'skills/xjb-coding/scripts/release');
const read = f => readFileSync(f,'utf8');
const posix = {skip:process.platform==='win32'};
function releaseFixture(t) {
  mkdirSync(path.join(root,'tmp'), {recursive:true});
  const dir = mkdtempSync(path.join(root,'tmp','release-test-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const work = path.join(dir,'project');
  mkdirSync(work);
  writeFileSync(dir+'/gitconfig','[user]\nname = Test\nemail = fixture@example.invalid\n');
  const env = {...process.env, RUNNER_TEMP:dir, GITHUB_OUTPUT:dir+'/output', GITHUB_ACTIONS:'true',
    GITHUB_REPOSITORY:'fixture/project', TARGET_OS:'linux', TARGET_ARCH:'amd64',
    PATH:dir+path.delimiter+process.env.PATH, GIT_CONFIG_NOSYSTEM:'1', GIT_ALLOW_PROTOCOL:'file', GIT_CONFIG_GLOBAL:dir+'/gitconfig'};
  for (const key of ['GIT_DIR','GIT_WORK_TREE','GIT_INDEX_FILE','GH_TOKEN','GITHUB_TOKEN','VERSION','DRY_RUN']) delete env[key];
  function run(cmd,args,ok=true,cwd=work) {
    const r=spawnSync(cmd,args,{cwd,env,encoding:'utf8',timeout:30000});
    assert.ifError(r.error);
    assert.equal(r.status===0,ok,cmd+' '+args.join(' ')+'\n'+r.stdout+r.stderr);
    return r.stdout.trim();
  }
  return {dir,work,env,run};
}

// 按 release.md 的说明把模板放进项目，直接运行随模板提供的测试
const layout={'release.sh':'','git_tag.sh':'','release.yml':'.github/workflows/','requeue.yml':'.github/workflows/',
  'requeue.sh':'.github/scripts/','test_release.py':'.github/scripts/','test_requeue.py':'.github/scripts/'};
test('发布入口在安装包内可发现，模板的本仓配置都是空的',()=>{
  for (const name of ['SKILL.md','.auto_coding/start_coding.md','CLAUDE.md'])
    assert.match(read(path.join(kit,'../..',name)),/references\/release\.md/);
  const guide=read(path.join(kit,'../../references/release.md'));
  assert.deepEqual(readdirSync(kit).sort(),Object.keys(layout).sort());
  for(const name of Object.keys(layout)) assert(guide.includes('`'+name+'`'),name);
  const script=read(kit+'/release.sh');
  for(const key of ['prebuild','prebuild_files','check','build']) assert.match(script,new RegExp('^'+key+"='' ",'m'));
  assert.match(script,/^keep= /m);
  for(const key of ['sync','sync_files']) assert.match(read(kit+'/git_tag.sh'),new RegExp('^'+key+"='' ",'m'));
  const workflow=read(kit+'/release.yml');
  for(const role of ['prebuild','pin','build','publish','cleanup']) assert(workflow.includes('run: ./release.sh '+role+'\n'));
  assert.match(workflow,/PreBuild:\n    if: .*!github\.event\.repository\.fork \|\| inputs\.dry_run/);
});

test('模板放进项目后，随模板提供的两份测试都通过', posix, async t=>{
  const {work,env}=releaseFixture(t);
  for(const [file,dir] of Object.entries(layout)) {
    mkdirSync(work+'/'+dir,{recursive:true});
    copyFileSync(kit+'/'+file,work+'/'+dir+file);
  }
  mkdirSync(work+'/config');
  writeFileSync(work+'/config/config.go','const ProjectVersion = "v0.0.1"\n');
  await Promise.all(['test_release.py','test_requeue.py'].map(name=>
    promisify(execFile)('python3',['.github/scripts/'+name],{cwd:work,env,timeout:120000})));
});

test('插件申请兼容旧标题，Orca 跟进提交仍对应同一源码，失败不回退', {skip:process.platform==='win32'},t=>{
  const {dir,work,run,env}=releaseFixture(t);
  const git=(...args)=>run('git',args);
  const file=(f,data)=>writeFileSync(work+'/'+f,data);
  mkdirSync(work+'/.github',{recursive:true});
  for(const folder of ['scripts','skills','changelog']) mkdirSync(work+'/'+folder);
  file('.gitattributes','* text=auto eol=lf\n');
  for(const f of ['git_tag.sh','.github/release.sh','scripts/update_orca_catalog.sh']) file(f,read(root+f));
  for(const f of ['scripts/update_upstreams.sh','build.sh']) file(f,'exit 0\n');
  file('scripts/sync_public_infos.sh','jq \'{id:"fixture", version}\' agents.public.json > skills/orca-plugin.json\n');
  file('orca-catalog.json','{"owner":"test","plugins":[]}\n');
  env.ORCA_CLI_COMMAND=dir+'/orca';
  writeFileSync(env.ORCA_CLI_COMMAND,'#!/bin/bash\nset -eu\nif [[ $2 == release-entry ]]; then\n'+
    'jq --arg commit "$(git rev-parse HEAD)" \'{ok:true,result:{sourcePath:"skills",entry:{version,commit:$commit}}}\' agents.public.json\nfi\n',{mode:0o755});
  writeFileSync(dir+'/gitconfig','[user]\nname = Test\nemail = fixture@example.invalid\n');
  git('init','-qb','main');
  git('init','-q','--bare',dir+'/remote.git');
  git('remote','add','origin',dir+'/remote.git');
  const version=v=>file('agents.public.json',JSON.stringify({version:v,repository:'https://example.invalid/fixture'},null,2)+'\n');
  version('0.0.1');
  git('add','--','.gitattributes','.github','git_tag.sh','scripts','build.sh','orca-catalog.json','agents.public.json');
  git('commit','-qm','first');
  git('push','-q','origin','HEAD:refs/tags/latest','HEAD:refs/tags/v0.0.1');
  version('0.0.2');
  file('changelog/v0.0.2.md','legacy\n');
  git('add','--','agents.public.json','changelog');
  git('commit','-qm','Release:--: v0.0.2_2026-12-28_02:03:04_UTC');
  const check=(ok=true)=>{
    env.GITHUB_SHA=git('rev-parse','HEAD');
    writeFileSync(env.GITHUB_OUTPUT,'');
    run('bash',['.github/release.sh','target'],ok);
    return read(env.GITHUB_OUTPUT);
  };
  assert(check().includes('sha='+env.GITHUB_SHA));
  git('commit','--allow-empty','-qm','修复来源');
  check(false);
  run('bash',['git_tag.sh']);
  assert.equal(git('log','-1','--format=%s'),'同步 Orca 插件目录至 v0.0.3');
  const sha=git('rev-parse','HEAD^');
  assert(check().includes('sha='+sha));
  assert.equal(JSON.parse(read(work+'/orca-catalog.json')).plugins[0].releases[0].commit,sha);
  const notes=read(work+'/changelog/v0.0.3.md');
  assert.match(notes,/Commits: 1/);
  assert.match(notes,/修复来源/);
  assert.doesNotMatch(notes,/Release:--:|Prepare release|changelog\/v0\.0\.2/);
  assert.equal(git('ls-remote','--tags','origin').split('\n').length,2);
});
