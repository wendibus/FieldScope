import { isOutdoor } from './sports.ts';
import { origin, visible, coverage, type Cam, type Setup } from './geometry.ts';
export const fov=(c:Cam)=>2*Math.atan(c.sensorWidth/(2*c.focal))*180/Math.PI;
export function angularOverlap(s:Setup){
 const [a,b]=s.cameras,fa=fov(a),fb=fov(b);
 const intersection=Math.max(0,Math.min(a.yaw+fa/2,b.yaw+fb/2)-Math.max(a.yaw-fa/2,b.yaw-fb/2));
 return 100*intersection/Math.min(fa,fb);
}
export function withOverlap(s:Setup,percent:number,yaw=s.yaw,pitch=s.pitch):Setup {
 const [a,b]=s.cameras,fa=fov(a),fb=fov(b);
 const spread=(fa+fb)/2-Math.max(0,Math.min(100,percent))/100*Math.min(fa,fb);
 return {...s,yaw,pitch,cameras:[{...a,yaw:yaw-spread/2,pitch},{...b,yaw:yaw+spread/2,pitch}]};
}
export type Limits={distanceMin:number;distanceMax:number;offsetMin:number;offsetMax:number;heightMin:number;heightMax:number};
export type OptimizeMode='position'|'direction';
export function validLimits(l:Limits,s:Setup){
 return Object.values(l).every(Number.isFinite)&&l.distanceMin>=0&&l.distanceMax<=50&&l.distanceMin<=l.distanceMax&&l.offsetMin>=-s.length/2&&l.offsetMax<=s.length/2&&l.offsetMin<=l.offsetMax&&l.heightMin>=.5&&l.heightMax<=(isOutdoor(s.sport)?30:s.hallHeight-.1)&&l.heightMin<=l.heightMax;
}
export function defaultLimits(s:Setup):Limits{return {distanceMin:.5,distanceMax:isOutdoor(s.sport)?20:8,offsetMin:-s.length/2,offsetMax:s.length/2,heightMin:2,heightMax:Math.max(2,isOutdoor(s.sport)?15:s.hallHeight-.2)};}
// Coarse-to-fine bounded search, preserving optics, module spacing and target overlap.
export function optimize(s:Setup,mode:OptimizeMode,l:Limits,target:number){
 if(mode==='position'&&!validLimits(l,s))throw Error('Invalid search limits');
 const source=withOverlap(s,target);const samples:{x:number;y:number;z:number}[]=[];
 for(let x=0;x<=24;x++)for(let y=0;y<=36;y++)samples.push({x:(x/24-.5)*s.width,y:(y/36-.5)*s.length,z:0});
 const score=(candidate:Setup)=>{
  const origins=candidate.cameras.map(c=>origin(candidate,c));let seen=0;
  for(const p of samples)if(candidate.cameras.some((c,i)=>visible(c,origins[i],p)))seen++;
  return seen/samples.length;
 };
 const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
 let best:Setup=mode==='position'?{...source,x:s.width/2+clamp(s.x-s.width/2,l.distanceMin,l.distanceMax),y:clamp(s.y,l.offsetMin,l.offsetMax),height:clamp(s.height,l.heightMin,l.heightMax)}:source;
 let bestScore=score(best);
 const movement=(c:Setup)=> mode==='position'?Math.hypot(c.x-s.x,c.y-s.y,c.height-s.height):Math.hypot(c.yaw-s.yaw,c.pitch-s.pitch);
 const consider=(c:Setup)=>{const value=score(c);if(value>bestScore+1e-10||(Math.abs(value-bestScore)<1e-10&&movement(c)<movement(best))){best=c;bestScore=value;}};
 const grid=(min:number,max:number,n:number)=>Array.from({length:n+1},(_,i)=>min+(max-min)*i/n);
 if(mode==='position'){
  for(const distance of grid(l.distanceMin,l.distanceMax,8))for(const y of grid(l.offsetMin,l.offsetMax,12))for(const height of grid(l.heightMin,l.heightMax,8))consider({...source,x:s.width/2+distance,y,height});
  for(const divisor of [16,48]){
   const anchor=best;
   for(const dx of [-1,0,1])for(const dy of [-1,0,1])for(const dz of [-1,0,1])consider({...source,x:s.width/2+clamp(anchor.x-s.width/2+dx*(l.distanceMax-l.distanceMin)/divisor,l.distanceMin,l.distanceMax),y:clamp(anchor.y+dy*(l.offsetMax-l.offsetMin)/divisor,l.offsetMin,l.offsetMax),height:clamp(anchor.height+dz*(l.heightMax-l.heightMin)/divisor,l.heightMin,l.heightMax)});
  }
  best={...best,hallWidth:Math.max(best.hallWidth,2*best.x+1)};
 }else{
  for(const yaw of grid(-170,-10,32))for(const pitch of grid(0,85,34))consider(withOverlap(source,target,yaw,pitch));
  for(const step of [1,.25]){const anchor=best;for(const dx of [-1,0,1])for(const dy of [-1,0,1])consider(withOverlap(source,target,clamp(anchor.yaw+dx*step,-170,-10),clamp(anchor.pitch+dy*step,0,85)));}
 }
 return {setup:best,before:coverage(s),after:coverage(best),mode};
}
