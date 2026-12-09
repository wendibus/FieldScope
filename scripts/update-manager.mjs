import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, readFile, writeFile, rename, access } from 'node:fs/promises';
import path from 'node:path';
const exec=promisify(execFile);
export const trustedRemote=url=>/^(https:\/\/github\.com\/wendibus\/FieldScope(?:\.git)?|git@github\.com:wendibus\/FieldScope\.git)$/i.test(url.trim());
export const revisionValid=value=>typeof value==='string'&&/^[a-f0-9]{40}$/.test(value);
export async function command(file,args,cwd,extraEnv={}){
 return (await exec(file,args,{cwd,env:{...process.env,GIT_TERMINAL_PROMPT:'0',...extraEnv},timeout:180_000,maxBuffer:4*1024*1024})).stdout.trim();
}
export class UpdateManager {
 constructor({root,revision,active,run=command,build,persist}={}){
  this.root=root;this.active=active;this.history=[];this.run=run;
  this.build=build??(revision=>this.buildRelease(revision));
  this.persist=persist??(async data=>{const folder=path.join(root,'.fieldscope');await mkdir(folder,{recursive:true});await writeFile(path.join(folder,'current.json.tmp'),JSON.stringify(data));await rename(path.join(folder,'current.json.tmp'),path.join(folder,'current.json'));});
  this.status={enabled:true,phase:'idle',revision,lastChecked:null,latest:null};this.pending=null;
 }
 async buildRelease(revision){
  const folder=path.join(this.root,'.fieldscope','releases',revision);
  await mkdir(folder,{recursive:true});
  const archive=path.join(folder,'source.tar');
  await this.run('git',['archive','--format=tar','--output',archive,revision],this.root);
  await this.run('tar',['-xf',archive,'-C',folder],this.root);
  await this.run('npm',['ci','--ignore-scripts','--no-audit','--no-fund'],folder);
  await this.run('npm',['test'],folder);
  await this.run('npm',['run','build'],folder,{FIELDSCOPE_BUILD_ID:revision});
  const dist=path.join(folder,'dist');
  const manifest=JSON.parse(await readFile(path.join(dist,'version.json'),'utf8'));
  if(manifest.revision!==revision)throw Error('Build revision mismatch');
  await access(path.join(dist,'index.html'));
  return dist;
 }
 check(){
  if(this.pending)return this.pending;
  if(!this.status.enabled)return Promise.resolve(this.status);
  this.pending=this.performCheck().finally(()=>{this.pending=null;});return this.pending;
 }
 async performCheck(){
  this.status={...this.status,phase:'checking',lastChecked:new Date().toISOString()};
  try{
   if(!trustedRemote(await this.run('git',['remote','get-url','origin'],this.root)))throw Error('Untrusted remote');
   if(await this.run('git',['status','--porcelain'],this.root)){this.status.phase='localChanges';return this.status;}
   await this.run('git',['fetch','--no-tags','origin','refs/heads/master:refs/remotes/origin/master'],this.root);
   const next=await this.run('git',['rev-parse','refs/remotes/origin/master'],this.root);
   if(!revisionValid(next)||!revisionValid(this.status.revision))throw Error('Invalid revision');
   this.status.latest=next;
   if(next===this.status.revision){this.status.phase='idle';return this.status;}
   // Do not install a rewritten or older history automatically.
   await this.run('git',['merge-base','--is-ancestor',this.status.revision,next],this.root);
   this.status.phase='building';
   const active=await this.build(next);
   await this.persist({revision:next,active});
   this.history=[this.active,...this.history].slice(0,3);this.active=active;
   this.status={...this.status,revision:next,phase:'idle'};
  }catch{this.status.phase='error';}
  return this.status;
 }
}
