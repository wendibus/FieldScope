import {test} from 'node:test';
import assert from 'node:assert/strict';
import {visible,ray,ground,origin,coverage} from '../src/geometry.ts';
const cam={id:'A',offset:0,yaw:-90,pitch:45,focal:3,sensorWidth:6,sensorHeight:6,profile:''};
const setup={length:28,width:15,hallLength:36,hallWidth:24,hallHeight:8,x:8.5,y:0,height:3,yaw:-90,pitch:45,baseline:0,cameras:[cam,{...cam,id:'B'}]};
test('45 degree optical axis meets the floor one mounting height away',()=>{
 const o=origin(setup,cam),p=ground(o,ray(cam,0,0));assert.ok(Math.abs(p.x-5.5)<1e-10);assert.ok(Math.abs(p.y)<1e-10);assert.equal(p.z,0);assert.ok(visible(cam,o,p));
});
test('points behind camera and upward rays are excluded',()=>{
 assert.equal(visible(cam,origin(setup,cam),{x:20,y:0,z:0}),false);assert.equal(ground({x:0,y:0,z:3},{x:1,y:0,z:1}),null);
});
test('identical cameras overlap over their entire covered floor area',()=>{
 const result=coverage(setup);assert.ok(result.total>0);assert.equal(result.overlap,result.total);
});
test('oppositely pointing cameras have no common coverage',()=>{
 const result=coverage({...setup,cameras:[cam,{...cam,yaw:90}]});assert.equal(result.overlap,0);
});
test('module spacing is centered around mounting position',()=>{
 const a=origin(setup,{...cam,offset:-.2}),b=origin(setup,{...cam,offset:.2});assert.ok(Math.abs(Math.hypot(a.x-b.x,a.y-b.y)-.4)<1e-10);assert.equal((a.y+b.y)/2,setup.y);
});

const {hallHit,scene}=await import('../src/scene.ts');
test('hall rays terminate at the closest floor, wall or ceiling',()=>{
 const o={x:0,y:0,z:3};
 assert.equal(hallHit(setup,o,{x:0,y:0,z:1}).surface,'ceiling');
 assert.equal(hallHit(setup,o,{x:0,y:0,z:1}).point.z,8);
 assert.equal(hallHit(setup,o,{x:1,y:0,z:0}).point.x,12);
 assert.equal(hallHit(setup,o,{x:0,y:-1,z:0}).point.y,-18);
 assert.equal(hallHit(setup,o,{x:0,y:0,z:-1}).surface,'floor');
 assert.equal(hallHit(setup,o,{x:1,y:0,z:-1}).surface,'floor');
});
test('scene geometry stays finite and above the floor',()=>{
 const faces=scene(setup);assert.ok(faces.length>100);
 for(const face of faces)for(const p of face.points){assert.ok([p.x,p.y,p.z].every(Number.isFinite));assert.ok(p.z>=0);}
});
