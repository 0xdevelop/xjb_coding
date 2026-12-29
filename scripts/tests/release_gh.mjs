#!/usr/bin/env node
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';

const root = process.env.RELEASE_TEST_DIR;
assert(root && existsSync(root + '/remote.git/HEAD'));
const args = process.argv.slice(2);
assert.equal(args.shift(), 'api');
const endpoint = args.find(v => v.includes('repos/fixture/project/'));
const method = args.includes('-X') ? args[args.indexOf('-X')+1] : 'GET';
const field = name => args.find(v => v.startsWith(name+'='))?.slice(name.length+1);
const state = root + '/releases.json';
const all = JSON.parse(readFileSync(state, 'utf8'));
const draft = all[0];
const save = () => writeFileSync(state, JSON.stringify(all));
const data = id => root + '/asset-' + id;
const api = 'repos/fixture/project/releases';
if (endpoint === api+'?per_page=100') {
  console.log(JSON.stringify(all.slice(0,2)));
  console.log(JSON.stringify(all.slice(2)));
} else if (method === 'POST' && endpoint === api) {
  all.unshift({id:91, draft:true, prerelease:false, name:field('name'), author:{login:'github-actions[bot]'},
    tag_name:field('tag_name'),target_commitish:field('target_commitish'),assets:[]});
  save();
  console.log(91);
} else if (method === 'POST' && endpoint.startsWith('https://uploads.github.com/'+api+'/91/assets?')) {
  const url = new URL(endpoint);
  const bytes = readFileSync(args[args.indexOf('--input')+1]);
  const id = 100+draft.assets.length;
  const name = url.searchParams.get('name');
  assert(draft.draft && !draft.assets.find(a => a.name===name));
  draft.assets.push({name,id,label:url.searchParams.get('label'),size:bytes.length,state:'uploaded',
    digest:'sha256:'+createHash('sha256').update(bytes).digest('hex')});
  writeFileSync(data(id), bytes);
  save();
  if (process.env.DROP_REPLY && id===100) process.exit(1);
  console.log(id);
} else if (method === 'GET' && endpoint.startsWith(api+'/assets/')) {
  process.stdout.write(readFileSync(data(Number(endpoint.split('/').at(-1)))));
} else if (method === 'GET' && [api+'/91',api+'/latest'].includes(endpoint)) {
  if (endpoint.endsWith('latest')) assert(!draft.draft);
  console.log(JSON.stringify(draft));
} else if (method === 'PATCH' && endpoint === api+'/91') {
  assert(draft.draft && draft.target_commitish===field('target_commitish') && field('draft')==='false');
  draft.tag_name=field('tag_name');
  draft.draft=false;
  execFileSync('git',['--git-dir='+root+'/remote.git','tag',draft.tag_name,draft.target_commitish]);
  save();
  if (process.env.DROP_REPLY) process.exit(1);
} else if (method==='GET' && endpoint.includes('/actions/runs/')) {
  const id=Number(endpoint.split('/').at(-1));
  const repo={full_name:'fixture/project'};
  const record=JSON.parse(readFileSync(root+'/runs.json','utf8'))[id];
  if(!record) process.exit(1);
  console.log(JSON.stringify({id,repository:repo,head_repository:repo,event:'push',status:'completed',conclusion:'failure',
    head_branch:'main',path:'.github/workflows/release.yml',...record}));
} else if (method==='GET' && endpoint.startsWith(api+'/')) {
  const record=all.find(r=>r.id===Number(endpoint.split('/').at(-1)));
  assert(record);
  if(record.id===82) record.updated_at='2026-12-29T06:00:02Z';
  if(record.id===83) record.draft=false;
  console.log(JSON.stringify(record));
} else if (method === 'DELETE' && [89,80,79].some(id=>endpoint===api+'/'+id)) {
  const index=all.findIndex(r=>endpoint===api+'/'+r.id);
  assert(index>=0);
  all.splice(index,1);
  save();
} else {
  throw Error('unexpected simulated request '+method+' '+endpoint);
}
