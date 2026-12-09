import {test} from 'node:test';
import assert from 'node:assert/strict';
import {UpdateManager,trustedRemote} from '../scripts/update-manager.mjs';
import {validPlanning} from '../src/planning-storage.ts';
const old='a'.repeat(40),next='b'.repeat(40);
function fixture(options={}){
 const calls=[];
 const run=async(file,args)=>{
  calls.push([file,...args]);
  if(args[0]==='remote')return options.remote??'https://github.com/wendibus/FieldScope.git';
  if(args[0]==='status')return options.dirty?' M src/file.ts':'';
  if(args[0]==='rev-parse')return next;
  if(args[0]==='merge-base'&&options.diverged)throw Error('Diverged');
  return '';
 };
 let builds=0,persisted=null;
 const manager=new UpdateManager({root:'/repo',active:'/old',revision:old,run,build:async()=>{builds++;if(options.failBuild)throw Error('Build failed');return '/new';},persist:async value=>{if(options.failPersist)throw Error('Disk full');persisted=value;}});
 return {manager,calls,builds:()=>builds,persisted:()=>persisted};
}
test('validated candidate is activated without changing the source checkout',async()=>{
 const f=fixture();await f.manager.check();assert.equal(f.manager.active,'/new');assert.equal(f.manager.status.revision,next);assert.equal(f.persisted().revision,next);assert.deepEqual(f.manager.history,['/old']);
 assert.ok(!f.calls.some(c=>['pull','reset','checkout','merge'].includes(c[1])));
});
test('failed build or activation keeps the current release available',async()=>{
 for(const options of [{failBuild:true},{failPersist:true}]){const f=fixture(options);await f.manager.check();assert.equal(f.manager.active,'/old');assert.equal(f.manager.status.revision,old);assert.equal(f.manager.status.phase,'error');}
});
test('dirty checkout, changed remote and rewritten history are not installed',async()=>{
 for(const options of [{dirty:true},{remote:'https://example.com/FieldScope.git'},{diverged:true}]){const f=fixture(options);await f.manager.check();assert.equal(f.builds(),0);assert.equal(f.manager.active,'/old');}
 assert.equal(trustedRemote('https://github.com/wendibus/FieldScope.git.evil.test'),false);
});
test('overlapping update checks are coalesced',async()=>{const f=fixture();await Promise.all([f.manager.check(),f.manager.check(),f.manager.check()]);assert.equal(f.builds(),1);});
test('unreachable remote keeps existing release',async()=>{const f=fixture();f.manager.run=async()=>{throw Error('Offline');};await f.manager.check();assert.equal(f.manager.status.phase,'error');assert.equal(f.manager.active,'/old');});
test('stored planning rejects corrupted or incompatible data',()=>{
 assert.equal(validPlanning(null),false);assert.equal(validPlanning({schema:2}),false);assert.equal(validPlanning({schema:1,setup:{},target:50,limits:{}}),false);
 const cam={id:'A',offset:0,yaw:-90,pitch:20,focal:2.8,sensorWidth:6.4,sensorHeight:4.8,profile:''};
 const value={schema:1,setup:{sport:'futsal',length:40,width:20,hallLength:48,hallWidth:30,hallHeight:8,height:4,baseline:.13,x:12,y:0,yaw:-90,pitch:20,cameras:[cam,{...cam,id:'B'}]},target:30,limits:{distanceMin:0,distanceMax:5,offsetMin:-5,offsetMax:5,heightMin:2,heightMax:6}};
 assert.equal(validPlanning(value),true);assert.equal(validPlanning({...value,setup:{...value.setup,cameras:[{...cam,focal:0},cam]}}),false);
});
