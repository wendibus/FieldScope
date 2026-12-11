import type { P3, Setup, Sport } from './geometry.ts';
export const sportNames={basketball:'Basketball',futsal:'Futsal',football:'Football',handball:'Handball',americanFootball:'American football',rugby:'Rugby union'} as const;
export const sportIds=Object.keys(sportNames) as Sport[];
export const isOutdoor=(sport?:Sport)=>sport==='football'||sport==='americanFootball'||sport==='rugby';
export const presets:Record<Sport,{length:number;width:number;hallLength:number;hallWidth:number;hallHeight:number;height:number}>={
 handball:{length:40,width:20,hallLength:48,hallWidth:30,hallHeight:9,height:4},
 americanFootball:{length:109.728,width:48.768,hallLength:125,hallWidth:70,hallHeight:20,height:8},
 rugby:{length:120,width:70,hallLength:135,hallWidth:90,hallHeight:20,height:8},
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
 if(sport==='americanFootball'){
  const end=9.144,goal=L-end;
  for(let i=0;i<=20;i++){const y=-goal+i*(2*goal/20);path([[-W,y],[W,y]]);}
  for(let i=1;i<100;i++){const y=-goal+i*(2*goal/100);for(const x of [-2.8194,2.8194])path([[x-.3048,y],[x+.3048,y]]);}
  return lines;
 }
 if(sport==='rugby'){
  const goal=L-10;
  for(const sign of [-1,1]){for(const d of [0,22])path([[-W,sign*(goal-d)],[W,sign*(goal-d)]]);
   for(const y of [sign*(goal-5),sign*10])for(let x=-W;x<W;x+=7)path([[x,y],[Math.min(x+5,W),y]]);
  }
  for(const x of [-W+5,-W+15,W-15,W-5])for(let y=-goal;y<goal;y+=7)path([[x,y],[x,Math.min(y+5,goal)]]);
  return lines;
 }
 if(sport==='handball'){
  circle(0,0,2);
  for(const sign of [-1,1]){
   const arc=(r:number,dashed:boolean)=>{
    for(const side of [-1,1]){const points=Array.from({length:65},(_,i)=>{const a=i*Math.PI/128;return [side*(1.5+r*Math.cos(a)),sign*(L-r*Math.sin(a))];});if(dashed){for(let i=0;i<64;i+=4)path(points.slice(i,i+3));}else path(points);}
    if(dashed){for(let x=-1.5;x<1.5;x+=.6)path([[x,sign*(L-r)],[x+.3,sign*(L-r)]]);}else path([[-1.5,sign*(L-r)],[1.5,sign*(L-r)]]);
   };arc(6,false);arc(9,true);
   path([[-.5,sign*(L-7)],[.5,sign*(L-7)]]);path([[-.075,sign*(L-4)],[.075,sign*(L-4)]]);
  }return lines;
 }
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
