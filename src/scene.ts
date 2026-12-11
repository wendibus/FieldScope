import { isOutdoor } from './sports.ts';
import type { P3, Setup } from './geometry';
export type Face = { points:P3[]; color:string };
const add=(a:P3,b:P3):P3=>({x:a.x+b.x,y:a.y+b.y,z:a.z+b.z});
const scale=(a:P3,t:number):P3=>({x:a.x*t,y:a.y*t,z:a.z*t});
const cross=(a:P3,b:P3):P3=>({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x});
const unit=(a:P3)=>scale(a,1/Math.hypot(a.x,a.y,a.z));
export function scene(s:Setup):Face[]{
 const faces:Face[]=[];
 const box=(x:number,y:number,z:number,w:number,d:number,h:number,color:string)=>{
  const p=[{x:x-w/2,y:y-d/2,z},{x:x+w/2,y:y-d/2,z},{x:x+w/2,y:y+d/2,z},{x:x-w/2,y:y+d/2,z},{x:x-w/2,y:y-d/2,z:z+h},{x:x+w/2,y:y-d/2,z:z+h},{x:x+w/2,y:y+d/2,z:z+h},{x:x-w/2,y:y+d/2,z:z+h}];
  for(const ids of [[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7]])faces.push({points:ids.map(i=>p[i]),color});
 };
 const tube=(a:P3,b:P3,r:number,color:string,n=8)=>{
  const axis=unit({x:b.x-a.x,y:b.y-a.y,z:b.z-a.z});const u=unit(cross(axis,Math.abs(axis.z)>.9?{x:1,y:0,z:0}:{x:0,y:0,z:1})),v=cross(axis,u);
  const ring=(o:P3,i:number)=>add(o,add(scale(u,r*Math.cos(i*2*Math.PI/n)),scale(v,r*Math.sin(i*2*Math.PI/n))));
  for(let i=0;i<n;i++)faces.push({points:[ring(a,i),ring(a,i+1),ring(b,i+1),ring(b,i)],color});
  faces.push({points:Array.from({length:n},(_,i)=>ring(b,i)),color});
 };
 const sphere=(o:P3,r:number,color:string)=>{
  const p=(a:number,b:number)=>({x:o.x+r*Math.sin(a)*Math.cos(b),y:o.y+r*Math.sin(a)*Math.sin(b),z:o.z+r*Math.cos(a)});
  for(let j=0;j<6;j++)for(let i=0;i<10;i++)faces.push({points:[p(j*Math.PI/6,i*Math.PI/5),p((j+1)*Math.PI/6,i*Math.PI/5),p((j+1)*Math.PI/6,(i+1)*Math.PI/5),p(j*Math.PI/6,(i+1)*Math.PI/5)],color});
 };
 if(!s.sport||s.sport==='basketball')for(const sign of [-1,1]){
  const by=sign*(s.length/2-1.2),cy=by-sign*.375,post=sign*(s.length/2+.8);
  box(0,post,0,1.3,1,.35,'#253f55');box(0,post,.35,.3,.3,3.3,'#334e60');
  tube({x:0,y:post,z:3.55},{x:0,y:by,z:3.55},.09,'#526776');
  box(0,by,2.9,1.8,.07,1.05,'#cbdce1');
  for(const x of [-.9,.9])box(x,by-sign*.05,2.9,.045,.045,1.05,'#f8faf8');
  for(const z of [2.9,3.95])box(0,by-sign*.05,z,1.8,.045,.045,'#f8faf8');
  for(const x of [-.295,.295])box(x,by-sign*.06,3.05,.035,.035,.45,'#ffffff');
  for(const z of [3.05,3.5])box(0,by-sign*.06,z,.59,.035,.035,'#ffffff');
  tube({x:0,y:by,z:3.05},{x:0,y:cy,z:3.05},.025,'#e36625');
  for(let i=0;i<32;i++){
   const a=i*2*Math.PI/32,b=(i+1)*2*Math.PI/32;
   tube({x:.225*Math.cos(a),y:cy+.225*Math.sin(a),z:3.05},{x:.225*Math.cos(b),y:cy+.225*Math.sin(b),z:3.05},.018,'#ed6527',5);
  }
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6,b=a+.3;
   tube({x:.225*Math.cos(a),y:cy+.225*Math.sin(a),z:3.03},{x:.13*Math.cos(b),y:cy+.13*Math.sin(b),z:2.63},.008,'#faf9ef',4);
   tube({x:.13*Math.cos(b),y:cy+.13*Math.sin(b),z:2.63},{x:.225*Math.cos(a+.52),y:cy+.225*Math.sin(a+.52),z:3.03},.008,'#faf9ef',4);
  }
 }
 if(s.sport==='football'||s.sport==='futsal'||s.sport==='handball')for(const sign of [-1,1]){
  const half=s.sport==='football'?3.66:1.5,h=s.sport==='football'?2.44:2,depth=s.sport==='football'?2:1.2,y=sign*s.length/2,back=y+sign*depth;
  for(const x of [-half,half]){tube({x,y,z:0},{x,y,z:h},.05,'#ffffff');tube({x,y,z:h},{x,y:back,z:h*.7},.035,'#c7d2d7');tube({x,y:back,z:0},{x,y:back,z:h*.7},.035,'#c7d2d7');}
  tube({x:-half,y,z:h},{x:half,y,z:h},.05,'#ffffff');
  for(let x=-half;x<=half+.01;x+=.3)tube({x,y:back,z:0},{x,y:back,z:h*.7},.008,'#dbe6e7',4);
  for(let z=0;z<=h*.7;z+=.25)tube({x:-half,y:back,z},{x:half,y:back,z},.008,'#dbe6e7',4);
  for(const x of [-half,half])for(let z=.2;z<h;z+=.25)tube({x,y,z},{x,y:back,z:z*.7},.008,'#dbe6e7',4);
 }
 if(s.sport==='rugby'||s.sport==='americanFootball')for(const sign of [-1,1]){
  const rugby=s.sport==='rugby',y=sign*(s.length/2-(rugby?10:0)),half=rugby?2.8:2.8194,h=rugby?3:3.048,color=rugby?'#ffffff':'#f6ce36';
  tube({x:-half,y,z:h},{x:half,y,z:h},.07,color);
  for(const x of [-half,half])tube({x,y,z:rugby?0:h},{x,y,z:rugby?10:13.716},.07,color);
  if(!rugby)tube({x:0,y,z:0},{x:0,y,z:h},.12,color);
 }
 const players=[[-.30,-.20,0],[-.03,-.15,0],[.25,-.18,0],[-.21,.12,1],[.09,.17,1],[.34,.11,1],[0,.025,2]];
 players.forEach(([px,py,team],i)=>{
  const x=px*s.width,y=py*s.length,jersey=team===0?'#247cc6':team===1?'#de503b':'#e5bd45',skin=i%2?'#9c674b':'#d6a17b';
  const p=(dx:number,dy:number,z:number)=>({x:x+dx,y:y+dy,z});
  box(x,y,.9,.42,.25,.57,jersey);box(x,y,.77,.43,.28,.22,'#243b50');
  sphere(p(0,0,1.69),.14,skin);tube(p(0,0,1.43),p(0,0,1.58),.07,skin);
  for(const side of [-1,1]){
   tube(p(side*.13,0,.84),p(side*.18,.04,.45),.075,skin);
   tube(p(side*.18,.04,.45),p(side*.22,-.03,.12),.06,skin);
   box(x+side*.22,y-.08,.03,.16,.3,.1,'#fafafa');
   tube(p(side*.25,0,1.4),p(side*.36,.03,1.13),.06,skin);
   tube(p(side*.36,.03,1.13),p(side*.3,-.12,.96),.05,skin);
  }
 });
 sphere({x:s.width*.09+.4,y:s.length*.17-.2,z:.13},.12,s.sport==='basketball'||!s.sport?'#dc792a':'#f3f4ed');
 return faces;
}
export function hallHit(s:Setup,o:P3,r:P3):{point:P3;surface:'floor'|'ceiling'|'wall';t:number}|null {
 if(isOutdoor(s.sport)){if(r.z>=-1e-9)return null;const t=-o.z/r.z;return t>0?{point:{x:o.x+t*r.x,y:o.y+t*r.y,z:0},surface:'floor',t}:null;}
 let hit:ReturnType<typeof hallHit>=null;
 for(const [axis,limit,surface] of [['z',0,'floor'],['z',s.hallHeight,'ceiling'],['x',-s.hallWidth/2,'wall'],['x',s.hallWidth/2,'wall'],['y',-s.hallLength/2,'wall'],['y',s.hallLength/2,'wall']] as const){
  if(Math.abs(r[axis])<1e-9)continue;const t=(limit-o[axis])/r[axis];if(t<1e-6||(hit&&t>=hit.t))continue;
  const p={x:o.x+t*r.x,y:o.y+t*r.y,z:o.z+t*r.z};
  if(Math.abs(p.x)<=s.hallWidth/2+1e-6&&Math.abs(p.y)<=s.hallLength/2+1e-6&&p.z>=-1e-6&&p.z<=s.hallHeight+1e-6)hit={point:p,surface,t};
 }
 return hit;
}
