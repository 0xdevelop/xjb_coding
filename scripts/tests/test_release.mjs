import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync, existsSync} from 'node:fs';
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
  const input = path.join(dir,'input');
  mkdirSync(input+'/.github/scripts',{recursive:true});
  mkdirSync(input+'/config');
  writeFileSync(input+'/config/config.go','const ProjectVersion = "v0.0.999"\n');
  writeFileSync(input+'/go.mod','module fixture\n\ngo 1.24\n');
  for(const file of ['build.sh','pre_build.sh','adapter.sh','.github/scripts/fltk.sh'])
    writeFileSync(input+'/'+file,'exit 1\n');
  const env = {...process.env, RELEASE_TEST_DIR:dir, RUNNER_TEMP:dir, GITHUB_OUTPUT:dir+'/output',
    GITHUB_REPOSITORY:'fixture/project', GITHUB_REF:'refs/heads/main', GITHUB_RUN_ID:'701', OPERATION:'full',
    PATH:dir+path.delimiter+process.env.PATH, GIT_CONFIG_NOSYSTEM:'1', GIT_ALLOW_PROTOCOL:'file', GIT_CONFIG_GLOBAL:dir+'/gitconfig'};
  for (const key of ['GIT_DIR','GIT_WORK_TREE','GIT_INDEX_FILE','GH_TOKEN','GITHUB_TOKEN']) delete env[key];
  function run(cmd,args,ok=true,cwd=work) {
    const r=spawnSync(cmd,args,{cwd,env,encoding:'utf8',timeout:30000});
    assert.ifError(r.error);
    assert.equal(r.status===0,ok,cmd+' '+args.join(' ')+'\n'+r.stdout+r.stderr);
    return r.stdout.trim();
  }
  function render(config,ok=true) {
    writeFileSync(input+'/.github/release.json',JSON.stringify(config));
    run(process.execPath,[kit+'/render.mjs',input+'/.github/release.json',work],ok,dir);
  }
  return {dir,input,work,env,run,render};
}

test('只读检测按 SDK 写回选型，保留自定义入口，线索冲突时停止推荐',t=>{
  const {dir,input,run}=releaseFixture(t);
  const detect=(cwd=input)=>JSON.parse(run(process.execPath,[kit+'/render.mjs','--detect'],true,cwd));
  assert.equal(detect(dir).profile,'unknown');
  writeFileSync(input+'/wails.json','{}');
  writeFileSync(input+'/.github/test_install_linux.sh','exit 1\n');
  assert.equal(detect().profile,'cli.json');
  assert(detect().evidence.includes('.github/test_install_linux.sh'));
  writeFileSync(input+'/build_sdk.sh','exit 1\n');
  assert.equal(detect().profile,'unknown');
  mkdirSync(input+'/.github/workflows');
  writeFileSync(input+'/.github/workflows/sdk.yml','- name: Build SDK\n  run: bash build_sdk.sh\n- name: Commit SDK\n  run: git push\n');
  assert.equal(detect().profile,'gui.json');
  assert(!existsSync(input+'/.github/release.json'));
  writeFileSync(input+'/.github/release.json',JSON.stringify(profile('cli')));
  assert.equal(detect().profile,'unknown');
  writeFileSync(input+'/.github/release.json',JSON.stringify(profile('gui')));
  assert.equal(detect().profile,'gui.json');
  assert.equal(detect(root).profile,'source');
});

test('发布入口在安装包内可发现，两种配置均生成独立工作流',t=>{
  for (const name of ['SKILL.md','.auto_coding/start_coding.md','CLAUDE.md']) {
    assert.match(read(path.join(kit,'../..',name)),/references\/release\.md/);
  }
  for (const name of ['gui','cli']) {
    const {render,work}=releaseFixture(t);
    const c=profile(name);
    if(name==='gui') delete c.requeueAttempts;
    render(c);
    const workflow=read(work+'/.github/workflows/release.yml');
    const script=read(work+'/.github/release.sh');
    assert(!/__[A-Z_]+__|upload-artifact|download-artifact/.test(workflow+script));
    assert.match(workflow,/Build release[\s\S]*Build test/);
    assert.equal(workflow.includes('PreBuild:'),name==='gui');
    for(const marker of ['Prepare release v','Release:--: v'])
      assert.equal(workflow.split("startsWith(github.event.head_commit.message, '"+marker+"')").length-1,name==='gui'?2:1);
    assert.equal(workflow.split('actions: read').length-1,1);
    assert.equal(workflow.includes('RemoveOldRelease:'),c.keep>0);
    assert.equal(script.includes('git push --force-with-lease='),c.keep>0);
    assert(workflow.includes('bash .github/release.sh cleanup'));
    assert(!existsSync(work+'/.github/workflows/requeue.yml'));
    assert(!existsSync(work+'/.github/scripts/requeue.sh'));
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
    {versionKey:undefined},{modes:['release,test']},{branch:'main*'},{requeueAttempts:1},{requeueAttempts:41}]) {
    render({...c,...changes},false);
    assert(!existsSync(work));
  }
});

test('先核实版本、项目脚本和工具链文件，校验失败不输出半套文件',t=>{
  const {input,work,render}=releaseFixture(t);
  const cli=profile('cli'), gui=profile('gui');
  writeFileSync(input+'/empty.sh','');
  writeFileSync(input+'/git_tag.sh','exit 1\n');
  for(const changes of [{check:'missing.sh'},{check:'empty.sh'},{check:'config'},{check:'git_tag.sh'},
    {versionFile:'missing.go'},{versionKey:'OtherVersion'},
    {setup:[{uses:cli.setup[0].uses,with:{'go-version-file':'missing.mod'}}]}]) render({...cli,...changes},false);
  for(const key of Object.keys(gui.steps)) render({...gui,steps:{...gui.steps,[key]:'typo.sh '+key}},false);
  render({...gui,requeueAttempts:3,sdkWorkflow:'requeue.yml'},false);
  if(process.platform!=='win32') {
    symlinkSync(kit+'/git_tag.sh',input+'/outside.sh');
    render({...cli,check:'outside.sh'},false);
  }
  for(const version of ['"v01.2.3"','"latest"','"v1.2.3"\nvar ProjectVersion = "v1.2.4"']) {
    writeFileSync(input+'/config/config.go','const ProjectVersion = '+version+'\n');
    render(cli,false);
  }
  assert(!existsSync(work));
  writeFileSync(input+'/version.json','{\n  "version": "1.2.3"\n}\n');
  render({...cli,versionFile:'version.json',versionKey:'version'});
  const plain=releaseFixture(t);
  writeFileSync(plain.input+'/VERSION','v1.2.3\n');
  plain.render({...cli,versionFile:'VERSION',versionKey:''});
});

test('可选重排只监听发布分支的本仓发布，限制总尝试次数',t=>{
  for(const name of ['cli','gui']) {
    const {work,render}=releaseFixture(t);
    render({...profile(name),branch:'stable',requeueAttempts:3});
    const workflow=read(work+'/.github/workflows/requeue.yml');
    assert.match(workflow,/workflows: \[Release_Build\]\s+branches: \['stable'\]/);
    assert.match(workflow,/head_repository.full_name == github.repository/);
    assert.match(workflow,/run_attempt < 3/);
    assert.match(workflow,/run_number .*run_attempt .*conclusion /);
    assert.match(workflow,/run_attempt >= 3 .*已达重排上限.*检查是否重排.*无需重排/);
    assert(!/head_sha|__[A-Z_]+__/.test(workflow));
    assert(existsSync(work+'/.github/scripts/requeue.sh'));
  }
});

test('仅当本轮全部失败项确实没领到 runner 才重排原运行的失败任务', {skip:process.platform==='win32'},t=>{
  const {dir,render,run,env}=releaseFixture(t);
  render({...profile('cli'),requeueAttempts:3});
  writeFileSync(dir+'/gh',`#!/bin/bash
case "$*" in
  'api --paginate repos/fixture/project/actions/runs/701/attempts/1/jobs?per_page=100') echo "$JOBS" ;;
  'api --paginate repos/fixture/project/check-runs/92/annotations?per_page=100') echo "$NOTES" ;;
  'api repos/fixture/project/actions/runs/701') echo "$CURRENT" ;;
  'run rerun 701 --failed') echo rerun ;;
  *) exit 1 ;;
esac
`,{mode:0o755});
  const check=(expected='',ok=true)=>assert.equal(run('bash',['.github/scripts/requeue.sh'],ok),expected);
  const job={id:90,conclusion:'cancelled',runner_id:null,check_run_url:'https://api.github.com/repos/fixture/project/check-runs/92'};
  const page=(...jobs)=>JSON.stringify({jobs});
  const current={status:'completed',conclusion:'failure',run_attempt:1};
  const queued=page({conclusion:'success'},{conclusion:'skipped'})+'\n'+page(job);
  Object.assign(env,{RUN_ID:'701',RUN_ATTEMPT:'1',CURRENT:JSON.stringify(current),
    NOTES:JSON.stringify([{message:'The job was not acquired by Runner of type hosted even after multiple attempts.'}])});
  for(const jobs of [page(),page({conclusion:'success'}),page({...job,check_run_url:null}),
    queued+'\n'+page({...job,runner_id:12,conclusion:'failure'})]) {
    env.JOBS=jobs;
    check();
  }
  env.JOBS=queued;
  for(const change of [{status:'queued'},{run_attempt:2},{conclusion:'cancelled'}]) {
    env.CURRENT=JSON.stringify({...current,...change});
    check();
  }
  env.CURRENT=JSON.stringify(current);
  check('rerun\n::notice::已请求重排第 1 次未分到运行器的失败项');
  env.NOTES='[{"message":"build failed"}]';
  check();
  env.JOBS='unavailable';
  check('',false);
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
  file('.gitattributes','* text=auto eol=lf\n');
  mkdirSync(work+'/changelog');
  file('changelog/v0.0.999.md','old\n');
  git('add','--','.gitattributes','.github','changelog','git_tag.sh','config','build.sh','adapter.sh');
  git('commit','-qm','first');
  const first=git('rev-parse','HEAD');
  const stamp='_2026-12-28_01:23:45_UTC';
  const real='修复中断恢复';
  const similar='Prepare release v0.0.999'+stamp+' 的对照';
  for(const title of ['Release:--: v0.0.998'+stamp,real,'Prepare release v0.0.999'+stamp,similar])
    git('commit','-q','--allow-empty','-m',title,'-m','Release:--: v0.0.996'+stamp);
  git('push','-q','origin','main');
  run('bash',['git_tag.sh']);
  assert.match(git('log','-1','--format=%s'),/^Prepare release v0\.1\.0_.*_UTC$/);
  const notes=read(work+'/changelog/v0.1.0.md');
  assert.deepEqual(notes.split('\n').filter(line=>line.startsWith('- ')).map(line=>line.split(' ').slice(3).join(' ')),
    ['first',real,similar]);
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
  const stale={draft:true,prerelease:false,author:{login:'github-actions[bot]'},name:'v0.0.999',target_commitish:first,
    updated_at:'2026-12-29T06:00:01Z',body:'old\n',assets:[]};
  const candidate=(id,patch={})=>({...stale,id,tag_name:'draft-'+id+'-'+first,...patch});
  const pastRun={head_sha:first};
  writeFileSync(dir+'/runs.json',JSON.stringify({
    67:{...pastRun,conclusion:'success'},68:pastRun,69:pastRun,70:pastRun,71:pastRun,72:pastRun,73:pastRun,74:pastRun,75:pastRun,76:pastRun,
    79:{head_sha:env.GITHUB_SHA},80:pastRun,81:{...pastRun,status:'in_progress'},82:pastRun,83:pastRun,84:{...pastRun,head_branch:'other'},
    85:{...pastRun,path:'.github/workflows/other.yml'},86:{...pastRun,repository:{full_name:'other/project'}},87:{head_sha:env.TARGET_SHA}
  }));
  const kept=[81,82,83,84,85,86,87,88].map(id=>candidate(id));
  kept.push(candidate(67),candidate(68,{body:'edited'}),candidate(69,{assets:[{uploader:{login:'owner'}}]}),candidate(70,{author:{login:'owner'}}),candidate(71,{prerelease:true}),candidate(72,{name:'v1.0.0'}),
    candidate(73,{tag_name:'draft-73-'+env.TARGET_SHA}),candidate(74,{tag_name:'draft-'+env.GITHUB_RUN_ID+'-'+first}),
    candidate(75,{name:'v0.0.998'}),candidate(76,{tag_name:'manual'}));
  const obsolete=[candidate(80),candidate(79,{name:'v0.1.0',body:notes,target_commitish:env.TARGET_SHA,tag_name:'draft-79-'+env.TARGET_SHA})];
  const published=releases();
  save([...published,...kept,...obsolete]);
  env.OPERATION='full';
  remote('update-ref','refs/tags/latest',first);
  api('cleanup',false);
  assert.deepEqual(releases(),[...published,...kept,...obsolete]);
  remote('update-ref','refs/tags/latest',env.TARGET_SHA);
  api('cleanup');
  api('cleanup');
  assert.deepEqual(releases(),[...published,...kept]);
  assert.equal(remote('rev-parse','latest'),env.TARGET_SHA);
  save(published);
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
