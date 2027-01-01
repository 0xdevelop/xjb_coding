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

// 脚本开头的配置以外，本仓和模板逐字相同
test('本仓的发版脚本取自模板，只有开头的配置不同',()=>{
  const body=f=>{const [head,...rest]=read(f).split(/^# 本仓配置.*$/m); return [head,rest.join('').split(/\r?\n\r?\n/).slice(1).join('\n\n')];};
  for(const name of ['release.sh','git_tag.sh']) assert.deepEqual(body(root+name),body(kit+'/'+name),name);
  for(const name of ['requeue.yml','requeue.sh','test_release.py','test_requeue.py']) assert.equal(read(root+layout[name]+name),read(kit+'/'+name),name);
});

test('前置更新的上游没有通过检查时，main 不变；通过才提交', posix, t=>{
  const {dir,work,env,run}=releaseFixture(t);
  const git=(...args)=>run('git',args);
  const file=(f,data)=>{ mkdirSync(path.dirname(work+'/'+f),{recursive:true}); writeFileSync(work+'/'+f,data); };
  for(const f of ['release.sh','scripts/prebuild.sh']) file(f,read(root+f));
  file('vendor/keep',''); file('skills/a.md','old\n');
  file('scripts/update_upstreams.sh','echo new > skills/a.md\n');
  file('pre_build.sh','grep -q old skills/a.md || exit "${BAD:-0}"\n');
  git('init','-qb','main'); git('init','-q','--bare','-b','main',dir+'/remote.git'); git('remote','add','origin',dir+'/remote.git');
  git('add','--','.'); git('commit','-qm','first'); git('push','-q','origin','main');
  const head=()=>run('git',['--git-dir='+dir+'/remote.git','rev-parse','main']);
  const before=head();
  env.BAD='1';
  run('bash',['release.sh','prebuild'],false);
  assert.equal(head(),before);
  git('reset','-q','--hard'); env.BAD='0';
  run('bash',['release.sh','prebuild']);
  assert.equal(run('git',['--git-dir='+dir+'/remote.git','diff','--name-only',before,'main']),'skills/a.md');
});

test('本仓发版把版本号写进全部宿主清单，和 changelog、标签一次推送', posix, t=>{
  const {dir,work,env,run}=releaseFixture(t);
  const git=(...args)=>run('git',args);
  const files=spawnSync('git',['ls-files','-z','--','.gitignore','*.json','*.sh','*.md','skills','release.sh','git_tag.sh'],{cwd:root,encoding:'utf8'}).stdout.split('\0');
  for(const f of files.filter(Boolean)) { mkdirSync(path.dirname(work+'/'+f),{recursive:true}); copyFileSync(root+f,work+'/'+f); }
  // Release 的状态不重要，这里只看仓库里写了什么
  writeFileSync(dir+'/gh','#!/bin/sh\necho "$*" >> "'+dir+'/gh.log"\n',{mode:0o755});
  git('init','-qb','main'); git('init','-q','--bare','-b','main',dir+'/remote.git'); git('remote','add','origin',dir+'/remote.git');
  git('add','--','.'); git('commit','-qm','first'); git('tag','latest'); git('push','-q','origin','main','latest');
  git('commit','--allow-empty','-qm','第二个提交');
  git('push','-q','origin','main');
  run('bash',['release.sh','pin']);
  const version=read(dir+'/output').match(/version=(v\S+)/)[1];
  git('checkout','-q','--','.');
  env.VERSION=version;
  run('bash',['release.sh','publish']);
  const {config,sync_files}=Object.fromEntries([...read(root+'git_tag.sh').matchAll(/^(config|sync_files)='([^']*)'/gm)].map(m=>[m[1],m[2].split(/\s+/)]));
  const changed=run('git',['--git-dir='+dir+'/remote.git','diff','--name-only','main^','main']).split('\n');
  assert.deepEqual(changed.sort(),[...config,...sync_files,'changelog/'+version+'.md'].sort());
  const show=f=>run('git',['--git-dir='+dir+'/remote.git','show','main:'+f]);
  assert.equal(JSON.parse(show('agents.public.json')).version,version);
  for(const f of sync_files.filter(f=>f.endsWith('.json'))) assert.equal(JSON.parse(show(f)).version,version.slice(1),f);
  assert.match(show('skills/xjb-coding/SKILL.md'),new RegExp('^version: '+version.slice(1)+'$','m'));
  assert.match(show('changelog/'+version+'.md'),/第二个提交/);
  const refs=run('git',['--git-dir='+dir+'/remote.git','rev-parse','main',version,'latest']).split('\n');
  assert.equal(new Set(refs).size,1);
  assert.match(read(dir+'/gh.log'),/release edit \S+ --draft=false --latest/);
});

// Windows 的 sed -i 会把 CRLF 写成 LF，文件大小变了，git 就认为有改动
test('Windows 换行和 sed 下，同步版本号只改动列出的清单', posix, t=>{
  const {dir,work,env,run}=releaseFixture(t);
  const git=(...args)=>run('git',args);
  const files=spawnSync('git',['ls-files','-z','--','.gitignore','.gitattributes','*.json','skills/xjb-coding','scripts/sync_public_infos.sh','git_tag.sh'],{cwd:root,encoding:'utf8'}).stdout.split('\0');
  for(const f of files.filter(Boolean)) { mkdirSync(path.dirname(work+'/'+f),{recursive:true}); copyFileSync(root+f,work+'/'+f); }
  git('init','-qb','main'); git('add','--','.'); git('commit','-qm','first');
  const sed=run('sh',['-c','command -v sed']);
  writeFileSync(dir+'/sed','#!/bin/sh\n'+sed+' "$@" || exit\n[ "$1" = -i ] || exit 0\nfor f in "$@"; do :; done\ntr -d "\\r" < "$f" > "$f.t" && cat "$f.t" > "$f" && rm "$f.t"\n',{mode:0o755});
  const windows=dir+'/windows';
  run('git',['-c','core.autocrlf=true','-c','core.eol=crlf','clone','-q',work,windows]);
  run('git',['config','core.autocrlf','true'],true,windows);
  assert.match(read(windows+'/skills/xjb-coding/references/release.md'),/\r\n/); // 确实是 Windows 的检出
  run('bash',['git_tag.sh','set','v9.9.9'],true,windows);
  assert.equal(JSON.parse(read(windows+'/plugin.json')).version,'9.9.9');
});
