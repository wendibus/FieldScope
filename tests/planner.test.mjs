import {test} from 'node:test';
import assert from 'node:assert/strict';
import {angularOverlap,withOverlap,defaultLimits,optimize,validLimits,fov} from '../src/planner.ts';
import {setSport,courtLines} from '../src/sports.ts';
import {hallHit,scene} from '../src/scene.ts';
import {messages,translate} from '../src/i18n.ts';
import {readFileSync} from 'node:fs';
const cam={id:'A',offset:-.065,yaw:-90,pitch:20,focal:2.8,sensorWidth:6.4,sensorHeight:4.8,profile:''};
const base=withOverlap({sport:'basketball',length:28,width:15,hallLength:36,hallWidth:24,hallHeight:8,x:8.5,y:0,height:3,yaw:-90,pitch:20,baseline:.13,cameras:[cam,{...cam,id:'B',offset:.065}]},30);
test('overlap is exact for equal and different lenses, including endpoints',()=>{
 for(const focal of [2.8,6,12])for(const target of [0,20,50,100]){
  const s=withOverlap({...base,cameras:[cam,{...base.cameras[1],focal}]},target);
  assert.ok(Math.abs(angularOverlap(s)-target)<1e-8);
 }
 assert.ok(fov({...cam,focal:6})<fov(cam));
});
test('direction optimization preserves placement and optics and meets overlap target',()=>{
 const s=withOverlap({...base,yaw:-160,pitch:70},30,-160,70),result=optimize(s,'direction',defaultLimits(s),30);
 for(const key of ['x','y','height','baseline'])assert.equal(result.setup[key],s[key]);
 for(let i=0;i<2;i++)for(const key of ['focal','sensorWidth','sensorHeight','offset'])assert.equal(result.setup.cameras[i][key],s.cameras[i][key]);
 assert.ok(Math.abs(angularOverlap(result.setup)-30)<1e-8);assert.ok(result.after.total>result.before.total);
});
test('position optimization stays inside bounds and preserves orientation',()=>{
 const limits={distanceMin:2,distanceMax:5,offsetMin:-2,offsetMax:2,heightMin:4,heightMax:6};
 const result=optimize(base,'position',limits,30).setup;
 assert.ok(result.x-base.width/2>=2&&result.x-base.width/2<=5);assert.ok(result.y>=-2&&result.y<=2);assert.ok(result.height>=4&&result.height<=6);
 assert.equal(result.yaw,base.yaw);assert.equal(result.pitch,base.pitch);assert.deepEqual(result.cameras,base.cameras);
 assert.equal(validLimits({...limits,heightMin:7},base),false);
 assert.throws(()=>optimize(base,'position',{...limits,distanceMin:9},30));
});
test('sport changes preserve optics, provide markings and render outdoor sky correctly',()=>{
 for(const sport of ['basketball','futsal','football','handball','americanFootball','rugby']){
  const s=setSport(base,sport);assert.deepEqual(s.cameras,base.cameras);assert.ok(courtLines(s.length,s.width,sport).length>5);assert.ok(scene(s).length>100);
  assert.ok(courtLines(s.length,s.width,sport).flat().every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
 }
 const s=setSport(base,'football');assert.equal(s.length,105);assert.equal(s.width,68);assert.equal(hallHit(s,{x:0,y:0,z:3},{x:0,y:0,z:1}),null);
});
test('every interface key has English, German and Spanish text',()=>{
 for(const key of Object.keys(messages))for(const lang of ['en','de','es'])assert.ok(translate(lang,key).trim().length>0);
});
test('served license matches repository license',()=>assert.equal(readFileSync('LICENSE','utf8'),readFileSync('public/LICENSE.txt','utf8')));

test('new outdoor sports include end areas and do not intersect a ceiling',()=>{
 for(const sport of ['americanFootball','rugby']){
  const s=setSport(base,sport);
  assert.equal(hallHit(s,{x:0,y:0,z:3},{x:0,y:0,z:1}),null);
  assert.ok(courtLines(s.length,s.width,sport).flat().every(p=>Math.abs(p.x)<=s.width/2+1e-8&&Math.abs(p.y)<=s.length/2+1e-8));
  assert.ok(scene(s).flatMap(f=>f.points).every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z)&&p.z>=0));
 }
 const handball=setSport(base,'handball');
 assert.equal(handball.length,40);assert.equal(handball.width,20);
 assert.equal(hallHit(handball,{x:0,y:0,z:3},{x:0,y:0,z:1}).surface,'ceiling');
});
