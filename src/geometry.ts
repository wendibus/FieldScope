export type Cam = { id: string; offset: number; yaw: number; pitch: number; focal: number; sensorWidth: number; sensorHeight: number; profile: string };
export type Sport = 'basketball' | 'futsal' | 'football' | 'handball' | 'americanFootball' | 'rugby';
export type Setup = { sport?: Sport; length: number; width: number; hallLength: number; hallWidth: number; hallHeight: number; x: number; y: number; height: number; yaw: number; pitch: number; baseline: number; cameras: [Cam, Cam] };
export type P3 = { x: number; y: number; z: number };
export const radians = (v:number) => v * Math.PI / 180;
export function origin(s:Setup,c:Cam):P3 { const a=radians(s.yaw);return {x:s.x+c.offset*Math.cos(a),y:s.y-c.offset*Math.sin(a),z:s.height}; }
export function visible(cam:Cam,o:P3,p:P3) {
 const a=radians(cam.yaw),b=radians(cam.pitch),dx=p.x-o.x,dy=p.y-o.y,dz=p.z-o.z;
 const right=dx*Math.cos(a)-dy*Math.sin(a),depth=dx*Math.sin(a)+dy*Math.cos(a);
 const vertical=dz*Math.cos(b)+depth*Math.sin(b),forward=depth*Math.cos(b)-dz*Math.sin(b);
 return forward>0 && Math.abs(right)<=forward*cam.sensorWidth/(2*cam.focal) && Math.abs(vertical)<=forward*cam.sensorHeight/(2*cam.focal);
}
export function ray(cam:Cam,u:number,v:number):P3 {
 const a=radians(cam.yaw),b=radians(cam.pitch),rx=u*cam.sensorWidth/(2*cam.focal),ry=v*cam.sensorHeight/(2*cam.focal);
 return {x:Math.sin(a)*Math.cos(b)+Math.cos(a)*rx-Math.sin(a)*Math.sin(b)*ry,y:Math.cos(a)*Math.cos(b)-Math.sin(a)*rx-Math.cos(a)*Math.sin(b)*ry,z:-Math.sin(b)+Math.cos(b)*ry};
}
export function ground(o:P3,r:P3):P3|null {if(r.z>=-0.00001)return null;const t=-o.z/r.z;return {x:o.x+t*r.x,y:o.y+t*r.y,z:0};}
export function coverage(s:Setup, n=80) {
 let union=0,both=0;const origins=s.cameras.map(c=>origin(s,c));
 for(let x=0;x<n;x++)for(let y=0;y<n;y++) {const p={x:((x+.5)/n-.5)*s.width,y:((y+.5)/n-.5)*s.length,z:0};const flags=s.cameras.map((c,i)=>visible(c,origins[i],p));if(flags.some(Boolean))union++;if(flags.every(Boolean))both++;}
 return {total:Math.round(union/n/n*100),overlap:Math.round(both/n/n*100)};
}
