import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';

const root = fileURLToPath(new URL('../../', import.meta.url));
const kit = path.join(root, 'skills/xjb-coding/scripts/release');
const read = f => readFileSync(f,'utf8');
const profile = name => JSON.parse(read(path.join(kit, name+'.json')));
function releaseFixture(t) {
  mkdirSync(path.join(root,'tmp'), {recursive:true});
  const dir = mkdtempSync(path.join(root,'tmp','release-test-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const work = path.join(dir,'project');
  const env = {...process.env, RELEASE_TEST_DIR:dir, RUNNER_TEMP:dir, GITHUB_OUTPUT:dir+'/output',
    GITHUB_REPOSITORY:'fixture/project', GITHUB_REF:'refs/heads/main', GITHUB_RUN_ID:'701', OPERATION:'full',
    PATH:dir+path.delimiter+process.env.PATH, GIT_CONFIG_NOSYSTEM:'1', GIT_CONFIG_GLOBAL:dir+'/gitconfig'};
  function run(cmd,args,ok=true,cwd=work) {
    const r=spawnSync(cmd,args,{cwd,env,encoding:'utf8',timeout:30000});
    assert.ifError(r.error);
    assert.equal(r.status===0,ok,cmd+' '+args.join(' ')+'\n'+r.stdout+r.stderr);
    return r.stdout.trim();
  }
  function render(config,ok=true) {
    writeFileSync(dir+'/config',JSON.stringify(config));
    run(process.execPath,[kit+'/render.mjs',dir+'/config',work],ok,dir);
  }
  return {dir,work,env,run,render};
}

test('发布入口在安装包内可发现，两种配置均生成独立工作流',t=>{
  for (const name of ['SKILL.md','.auto_coding/start_coding.md','CLAUDE.md']) {
    assert.match(read(path.join(kit,'../..',name)),/references\/release\.md/);
  }
  for (const name of ['gui','cli']) {
    const {render,work}=releaseFixture(t);
    const c=profile(name);
    render(c);
    const workflow=read(work+'/.github/workflows/release.yml');
    const script=read(work+'/.github/release.sh');
    assert(!/__[A-Z_]+__|upload-artifact|download-artifact/.test(workflow+script));
    assert.match(workflow,/Build release[\s\S]*Build test/);
    assert.equal(workflow.includes('PreBuild:'),name==='gui');
    assert.equal((script.match(/^    ".*\$\{version\}.*"$/gm)||[]).length,2*c.targets.length);
    if(name==='cli') assert(!/fltk|darwin|self-hosted/i.test(workflow+script));
    render(c,false);
  }
});

test('拒绝漏填、重复文件、越界脚本、模式和变量拼写错误',t=>{
  const {render,work}=releaseFixture(t);
  const c=profile('cli');
  for(const changes of [{extra:1},{keep:1},{asset:'demo_{version}.zip'}, {asset:'demo_{mode}_{version}_{oops}.zip'},
    {steps:{...c.steps,build:'../build.sh'}}, {setup:[{uses:'invalid',with:{}}]}, {targets:[]},
    {versionKey:undefined},{modes:['release,test']},{branch:'main*'}]) {
    render({...c,...changes},false);
    assert(!existsSync(work));
  }
});

for (const name of ['cli','gui']) test(name+' 升版、回读、失败重试、正式发布与修复', {skip:process.platform==='win32'},t=>{
  const {dir,work,render,run,env}=releaseFixture(t);
  const config=profile(name);
  const gui=name==='gui';
  if(gui) config.steps=Object.fromEntries(Object.keys(config.steps).map(k=>[k,'adapter.sh '+k]));
  render(config);
  const git=(...args)=>run('git',args);
  const api=(role,ok=true)=>run('bash',['.github/release.sh',role],ok);
  const state=dir+'/releases.json';
  const releases=()=>JSON.parse(read(state));
  const save=v=>writeFileSync(state,JSON.stringify(v));
  const file=(f,data)=>writeFileSync(work+'/'+f,data);
  writeFileSync(dir+'/gitconfig','[user]\n  name = Test\n  email = fixture@example.invalid\n');
  writeFileSync(dir+'/gh', read(new URL('./release_gh.mjs',import.meta.url)),{mode:0o755});
  writeFileSync(dir+'/sleep','#!/bin/bash\nexit 0\n',{mode:0o755});
  env.RUNNER_TEMP=dir+'/runner\\_temp';
  mkdirSync(env.RUNNER_TEMP);
  if(process.platform==='darwin') writeFileSync(dir+'/sha256sum','#!/bin/bash\nexec shasum -a 256 "$@"\n',{mode:0o755});
  save([]);
  mkdirSync(work+'/config');
  file('config/config.go','const ProjectVersion = "v0.0.999"\n');
  file('build.sh','set -eu\nif [[ $# -gt 0 ]]; then mkdir -p build; zip -q "build/demo_linux_amd64_$2_v0.1.0.zip" config/config.go; fi\n');
  file('adapter.sh','set -eu\ncase $1 in pin) git merge-base --is-ancestor "$2" "$3" ;; verify) test -s "$3" ;; *) exit 2 ;; esac\n');
  git('init','-qb','main');
  git('init','-q','--bare',dir+'/remote.git');
  git('remote','add','origin',dir+'/remote.git');
  git('add','--','.github','git_tag.sh','config','build.sh','adapter.sh');
  git('commit','-qm','first');
  git('push','-q','origin','main');
  const first=git('rev-parse','HEAD');
  run('bash',['git_tag.sh']);
  env.GITHUB_SHA=git('rev-parse','HEAD');
  assert.equal(git('ls-remote','--tags','origin'),'');
  assert.match(read(work+'/config/config.go'),/v0\.1\.0/);
  if(gui) {
    api('source');
    assert.match(read(env.GITHUB_OUTPUT),new RegExp(env.GITHUB_SHA));
    file('sdk','generated');
    git('add','--','sdk');
    git('commit','-qm','sdk');
    git('push','-q','origin','main');
    git('checkout','-q','--detach',env.GITHUB_SHA);
  }
  api('prepare');
  env.TARGET_SHA=git('rev-parse','HEAD');
  assert.equal(env.TARGET_SHA===env.GITHUB_SHA,!gui);
  assert.match(read(env.GITHUB_OUTPUT),new RegExp('draft=91\\nbuild=true\\nsha='+env.TARGET_SHA));
  env.DRAFT_ID='91';
  api('publish',false);
  assert.equal(git('ls-remote','--tags','origin'),'');
  for(const target of config.targets) {
    Object.assign(env,{TARGET_OS:target.os,TARGET_ARCH:target.arch,TARGET_EXT:target.ext});
    for(const mode of config.modes) {
      if(gui) {
        const asset=config.asset.replace('{mode}',mode).replace('{version}','v0.1.0')
          .replace('{os}',target.os).replace('{arch}',target.arch).replace('{ext}',target.ext);
        mkdirSync(path.dirname(work+'/'+asset),{recursive:true});
        file(asset,asset);
      } else run('bash',['build.sh','--package-only',mode]);
    }
    env.OPERATION='verify';
    const count=releases()[0].assets.length;
    api('verify');
    assert.equal(releases()[0].assets.length,count);
    env.OPERATION='full';
    env.DROP_REPLY='1';
    api('verify');
    api('verify');
    assert.equal(releases()[0].assets.length,count+2);
  }
  const ready=releases();
  const corrupt=structuredClone(ready);
  corrupt[0].assets[0].digest='sha256:'+'0'.repeat(64);
  save(corrupt);
  api('publish',false);
  assert.equal(git('ls-remote','--tags','origin'),'');
  save(ready);
  git('--git-dir='+dir+'/remote.git','update-ref','refs/heads/main',first);
  api('publish',false);
  assert.equal(git('ls-remote','--tags','origin'),'');
  git('--git-dir='+dir+'/remote.git','update-ref','refs/heads/main',env.TARGET_SHA);
  api('publish');
  api('publish');
  assert.equal(releases().length,1);
  assert(!releases()[0].draft);
  const remote=(...args)=>git('--git-dir='+dir+'/remote.git',...args);
  assert.equal(remote('rev-parse','v0.1.0'),env.TARGET_SHA);
  assert.equal(remote('rev-parse','latest'),env.TARGET_SHA);
  env.OPERATION='latest';
  delete env.DRAFT_ID;
  remote('update-ref','refs/tags/latest',first);
  api('publish');
  assert.equal(remote('rev-parse','latest'),env.TARGET_SHA);
  if(gui) {
    const all=releases();
    for(const [id,v] of [[90,'v0.0.999'],[89,'v0.0.777']]) {
      const old=JSON.parse(JSON.stringify(all[0]).replaceAll('v0.1.0',v));
      all.push({...old,id});
      git('tag',v,first);
      git('push','-q','origin','refs/tags/'+v);
    }
    save(all);
    env.OPERATION='cleanup';
    remote('update-ref','-d','refs/tags/v0.0.999');
    api('cleanup',false);
    assert.equal(releases().length,3);
    remote('update-ref','refs/tags/v0.0.999',first);
    api('cleanup');
    assert.deepEqual(releases().map(r=>r.id),[91,90]);
    assert.equal(git('ls-remote','--tags','origin','v0.0.777'),'');
    assert.equal(remote('rev-parse','v0.0.999'),first);
  }
});
