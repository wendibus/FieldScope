import type { P3, Setup, Sport } from './geometry.ts';
export const presets:Record<Sport,{length:number;width:number;hallLength:number;hallWidth:number;hallHeight:number;height:number}>={
 basketball:{length:28,width:15,hallLength:36,hallWidth:24,hallHeight:8,height:3},
 futsal:{length:40,width:20,hallLength:48,hallWidth:30,hallHeight:9,height:4},
 football:{length:105,width:68,hallLength:120,hallWidth:90,hallHeight:20,height:8},
};
export function setSport(s:Setup,sport:Sport):Setup {const p=presets[sport];return {...s,...p,sport,x:p.width/2+2,y:0};}
export function courtLines(l:number,w:number,sport:Sport='basketball'):P3[][]{
 const L=l/2,W=w/2,lines:P3[][]=[];
 const path=(pairs:number[][])=>lines.push(pairs.map(([x,y])=>({x,y,z:.04})));
 const circle=(cx:number,cy:number,r:number,start=0,end=Math.PI*2)=>path(Array.from({length:65},(_,i)=>{const a=start+(end-start)*i/64;return[cx+r*Math.cos(a),cy+r*Math.sin(a)];}));
 path([[-W,-L],[W,-L],[W,L],[-W,L],[-W,-L]]);path([[-W,0],[W,0]]);
 circle(0,0,sport==='football'?9.15:sport==='futsal'?3:1.8);
 for(const sign of [-1,1]){
  const rect=(half:number,depth:number)=>path([[-half,sign*L],[-half,sign*(L-depth)],[half,sign*(L-depth)],[half,sign*L]]);
  if(sport==='football'){
   rect(20.16,16.5);rect(9.16,5.5);circle(0,sign*(L-11),.15);
   const angle=Math.asin(5.5/9.15);circle(0,sign*(L-11),9.15,sign<0?angle:Math.PI+angle,sign<0?Math.PI-angle:2*Math.PI-angle);
  }else if(sport==='futsal'){
   // Two six-metre quarter circles centred at the outer edges of the goalposts.
   const y=sign*L;
   circle(-1.58,y,6,sign<0?Math.PI/2:Math.PI,sign<0?Math.PI:Math.PI*1.5);
   circle(1.58,y,6,sign<0?0:Math.PI*1.5,sign<0?Math.PI/2:Math.PI*2);
   path([[-1.58,sign*(L-6)],[1.58,sign*(L-6)]]);circle(0,sign*(L-6),.12);circle(0,sign*(L-10),.12);
  }else{
   const basket=sign*(L-1.575),foul=sign*(L-5.8);rect(2.45,5.8);
   circle(0,foul,1.8,sign<0?0:Math.PI,sign<0?Math.PI:Math.PI*2);
   const corner=Math.min(6.6,W-.2),angle=Math.acos(corner/6.75);
   circle(0,basket,6.75,sign<0?angle:Math.PI+angle,sign<0?Math.PI-angle:Math.PI*2-angle);
   for(const x of [-corner,corner])path([[x,sign*L],[x,basket-sign*Math.sqrt(6.75**2-corner**2)]]);
   circle(0,basket,1.25,sign<0?0:Math.PI,sign<0?Math.PI:Math.PI*2);
  }
 }
 return lines;
}
