import { useEffect, useMemo, useRef, useState } from 'react';
import './kamera-planer.css';

import { origin, visible, ray, ground, coverage, radians, type Cam, type Setup, type P3 } from './geometry';
type P2 = { x: number; y: number };
const original: Setup = {
  length: 28, width: 15, hallLength: 36, hallWidth: 24, hallHeight: 8, x: 8.5, y: 0, height: 3, yaw: -90, pitch: 20, baseline: .13,
  cameras: [
    { id: 'A', offset: -.065, yaw: -115, pitch: 20, focal: 2.8, sensorWidth: 6.4, sensorHeight: 4.8, profile: 'Manuell · 2,8 mm' },
    { id: 'B', offset: .065, yaw: -65, pitch: 20, focal: 2.8, sensorWidth: 6.4, sensorHeight: 4.8, profile: 'Manuell · 2,8 mm' },
  ],
};

function project(p: P3, view: { yaw: number; tilt: number; zoom: number }, w: number, h: number): P2 {
  const x = p.x * Math.cos(view.yaw) - p.y * Math.sin(view.yaw);
  const d = p.x * Math.sin(view.yaw) + p.y * Math.cos(view.yaw);
  const v = p.z * Math.cos(view.tilt) + d * Math.sin(view.tilt);
  const f = Math.min(w / 44, h / 38) * view.zoom;
  return { x: w / 2 + x * f, y: h * .62 - v * f };
}
function courtLines(l: number, w: number): P3[][] {
  const L = l / 2, W = w / 2, lines: P3[][] = [];
  lines.push([[-W,-L],[W,-L],[W,L],[-W,L],[-W,-L]].map(([x,y])=>({x,y,z:.04})));
  lines.push([[-W,0],[W,0]].map(([x,y])=>({x,y,z:.04})));
  const circle = (cx:number,cy:number,r:number,start=0,end=Math.PI*2) => lines.push(Array.from({length:65},(_,i)=>{const a=start+(end-start)*i/64;return{x:cx+r*Math.cos(a),y:cy+r*Math.sin(a),z:.04};}));
  circle(0,0,1.8);
  for(const s of [-1,1]){
    const basketY=s*(L-1.575), foulY=s*(L-5.8);
    lines.push([[-2.45,s*L],[-2.45,foulY],[2.45,foulY],[2.45,s*L]].map(([x,y])=>({x,y,z:.04})));
    circle(0,foulY,1.8,s<0?0:Math.PI,s<0?Math.PI:Math.PI*2);
    circle(0,basketY,6.75,s<0?0:Math.PI,s<0?Math.PI:Math.PI*2);
    circle(0,basketY,1.25,s<0?0:Math.PI,s<0?Math.PI:Math.PI*2);
    lines.push([{x:-7.5,y:s*L,z:.04},{x:-7.5,y:s*(L-5.8),z:.04}]);
    lines.push([{x:7.5,y:s*L,z:.04},{x:7.5,y:s*(L-5.8),z:.04}]);
  }
  return lines;
}
function draw(canvas: HTMLCanvasElement, s: Setup, view: { yaw:number; tilt:number; zoom:number }) {
  const r=canvas.getBoundingClientRect(), dpr=window.devicePixelRatio||1;
  canvas.width=Math.max(1,r.width*dpr); canvas.height=Math.max(1,r.height*dpr);
  const c=canvas.getContext('2d'); if(!c)return; c.scale(dpr,dpr);
  const w=r.width,h=r.height, p=(v:P3)=>project(v,view,w,h);
  const poly=(ps:P3[],fill:string,stroke?:string)=>{const q=ps.map(p);c.beginPath();c.moveTo(q[0].x,q[0].y);q.slice(1).forEach(v=>c.lineTo(v.x,v.y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}};
  const line=(ps:P3[],color:string,width=1)=>{const q=ps.map(p);c.beginPath();c.moveTo(q[0].x,q[0].y);q.slice(1).forEach(v=>c.lineTo(v.x,v.y));c.strokeStyle=color;c.lineWidth=width;c.stroke();};
  const L=s.length/2,W=s.width/2;
  const hallL=s.hallLength/2,hallW=s.hallWidth/2;
  poly([{x:-hallW,y:-hallL,z:0},{x:hallW,y:-hallL,z:0},{x:hallW,y:hallL,z:0},{x:-hallW,y:hallL,z:0}],'#d9d9d1');
  poly([{x:-W,y:-L,z:.02},{x:W,y:-L,z:.02},{x:W,y:L,z:.02},{x:-W,y:L,z:.02}],'#c9894b');
  const origins=s.cameras.map(cam=>origin(s,cam));
  const n=65;
  for(let ix=0;ix<n;ix++)for(let iy=0;iy<n;iy++){
    const x=-W+ix*s.width/n,y=-L+iy*s.length/n;
    const flags=s.cameras.map((cam,i)=>visible(cam,origins[i],{x:x+s.width/n/2,y:y+s.length/n/2,z:0}));
    if(flags.some(Boolean))poly([{x,y,z:.03},{x:x+s.width/n,y,z:.03},{x:x+s.width/n,y:y+s.length/n,z:.03},{x,y:y+s.length/n,z:.03}],flags.every(Boolean)?'#62b7a6':flags[0]?'#75a7c7':'#dfa466');
  }
  line([{x:s.x,y:s.y,z:0},{x:s.x,y:s.y,z:s.height}],'#273b48',3);
  line([{x:W,y:s.y,z:.06},{x:s.x,y:s.y,z:.06}],'#273b48',2);
  courtLines(s.length,s.width).forEach(v=>line(v,'rgba(255,255,255,.95)',1.55));
  for(const sign of [-1,1]){
    const by=sign*(L-1.2);
    line([{x:-.9,y:by,z:3.05},{x:.9,y:by,z:3.05}],'#eee8d7',3);
    line([{x:-.9,y:by,z:3.65},{x:.9,y:by,z:3.65}],'#eae4d7',3);
    line(Array.from({length:25},(_,i)=>{const a=2*Math.PI*i/24;return{x:.23*Math.cos(a),y:by-sign*.5+.23*Math.sin(a),z:3.05};}),'#e34b32',2);
  }
  const players=[[-4.5,-5.4,'blue'],[-.4,-4.3,'blue'],[3.8,-5.1,'blue'],[-3.2,3.2,'red'],[1.4,4.8,'red'],[5.1,3,'red'],[0,.6,'ref']] as const;
  players.forEach(([x,y,team],i)=>{const color=team==='blue'?'#2788d6':team==='red'?'#e64f3c':'#d7a544';line([{x,y,z:.1},{x,y,z:1.55}],team==='ref'?'#fff':color,4);const head=p({x,y,z:1.72});c.beginPath();c.arc(head.x,head.y,4,0,Math.PI*2);c.fillStyle=color;c.fill();c.fillStyle='#fff';c.font='700 8px system-ui';c.textAlign='center';c.fillText(team==='ref'?'S':String(i<3?i+4:i+1),head.x,head.y+3);});
  line(s.cameras.map(cam=>origin(s,cam)),'#273b48',4);
  s.cameras.forEach((cam,i)=>{const o=origin(s,cam),q=p(o);line([o,{x:o.x+Math.sin(cam.yaw*Math.PI/180)*2,y:o.y+Math.cos(cam.yaw*Math.PI/180)*2,z:o.z-Math.tan(cam.pitch*Math.PI/180)*2}],i?'#ed9850':'#3d9bea',2);c.beginPath();c.arc(q.x,q.y,7,0,Math.PI*2);c.fillStyle=i?'#ed9850':'#3d9bea';c.fill();c.strokeStyle='white';c.lineWidth=2;c.stroke();c.fillStyle='#23303c';c.font='700 10px system-ui';c.textAlign='left';c.fillText(`CAM ${cam.id}`,q.x+10,q.y+(i?14:-10));});
}
function CameraPreview({s, mode}:{s:Setup;mode:'A'|'B'|'stitch'}) {
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const canvas=ref.current;if(!canvas)return;const ctx=canvas.getContext('2d');if(!ctx)return;
  const w=mode==='stitch'?900:450,h=300;canvas.width=w;canvas.height=h;
  const img=ctx.createImageData(w,h),cam=s.cameras[mode==='B'?1:0],o=mode==='stitch'?{x:s.x,y:s.y,z:s.height}:origin(s,cam);
  const origins=s.cameras.map(c=>origin(s,c));
  const markings=courtLines(s.length,s.width).flatMap(points=>points.slice(1).map((b,i)=>[points[i],b]));
  for(let py=0;py<h;py++)for(let px=0;px<w;px++){
   let r:P3;
   if(mode==='stitch') {const a=radians(-90+(px/w-.5)*200),b=radians(s.pitch+(py/h-.5)*100);r={x:Math.sin(a)*Math.cos(b),y:Math.cos(a)*Math.cos(b),z:-Math.sin(b)};}
   else r=ray(cam,2*(px+.5)/w-1,1-2*(py+.5)/h);
   const p=ground(o,r);let color=[224,231,236];
   if(p){
    const inHall=Math.abs(p.x)<s.hallWidth/2&&Math.abs(p.y)<s.hallLength/2;
    color=inHall?[190,194,188]:[224,231,236];
    if(Math.abs(p.x)<=s.width/2&&Math.abs(p.y)<=s.length/2){
     const flags=s.cameras.map((c,i)=>visible(c,origins[i],p));
     color=[192,143,89];
     if(mode==='stitch')color=flags.every(Boolean)?[91,166,150]:flags[0]?[110,158,190]:flags[1]?[210,154,91]:[57,66,74];
     const onLine=markings.some(([a,b])=>{const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy,t=len?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/len)):0;return (p.x-a.x-t*dx)**2+(p.y-a.y-t*dy)**2<.035**2;});
     if(onLine&&(mode!=='stitch'||flags.some(Boolean)))color=[247,245,232];
    } else if(mode==='stitch'&&!s.cameras.some((c,i)=>visible(c,origins[i],p)))color=[57,66,74];
   }else if(mode==='stitch')color=[57,66,74];
   const at=(py*w+px)*4;img.data.set([...color,255],at);
  }
  ctx.putImageData(img,0,0);
 },[s,mode]);
 return <canvas ref={ref} aria-label={mode==='stitch'?'Schematische Panorama-Stitching-Vorschau':`Perspektivische Vorschau Kamera ${mode}`}/>;
}

export function KameraPlanerPage(){
  const canvas=useRef<HTMLCanvasElement>(null),[s,setS]=useState(original),[view,setView]=useState({yaw:-.58,tilt:.5,zoom:1.05}),[drag,setDrag]=useState<{x:number;y:number}|null>(null);
  const stats=useMemo(()=>coverage(s),[s]),percent=stats.total,fovs=s.cameras.map(c=>Math.round(2*Math.atan(c.sensorWidth/(2*c.focal))*180/Math.PI));
  useEffect(()=>{const el=canvas.current;if(!el)return;const render=()=>draw(el,s,view);render();const ro=new ResizeObserver(render);ro.observe(el);return()=>ro.disconnect();},[s,view]);
  const setCam=(i:number,key:keyof Cam,value:number|string)=>setS(prev=>{const cams=[...prev.cameras] as [Cam,Cam];cams[i]={...cams[i],[key]:value};return{...prev,cameras:cams};});
  const importProfile=(i:number,file?:File)=>{if(!file)return;const reader=new FileReader();reader.onload=()=>{try{const data=JSON.parse(String(reader.result)) as Record<string,unknown>;const fp=(data.fisheye_params??data) as Record<string,unknown>;const matrix=(fp.camera_matrix??data.camera_matrix) as number[][]|undefined;const width=Number(data.width??data.input_width??4032),height=Number(data.height??data.input_height??3040),fx=Number(matrix?.[0]?.[0]),fy=Number(matrix?.[1]?.[1]??fx);if(![fx,fy,width,height].every(v=>Number.isFinite(v)&&v>0))throw Error();const horiz=2*Math.atan(width/(2*fx))*180/Math.PI,vert=2*Math.atan(height/(2*fy))*180/Math.PI;setS(prev=>{const cams=[...prev.cameras] as [Cam,Cam];cams[i]={...cams[i],focal:6.4*fx/width,sensorWidth:6.4,sensorHeight:6.4*fx*height/(width*fy),profile:`${file.name} · ${horiz.toFixed(0)}° × ${vert.toFixed(0)}°`};return{...prev,cameras:cams};});}catch{window.alert('Kein unterstütztes Gyroflow-Objektivprofil: Kameramatrix fehlt.');}};reader.readAsText(file);};
  const slider=(label:string,value:number,min:number,max:number,step:number,unit:string,change:(v:number)=>void)=><label className="kp-control"><span>{label}<b>{value.toFixed(step<.1?2:step<1?1:0)} {unit}</b></span><input type="range" min={min} max={max} step={step} value={value} onChange={e=>change(Number(e.target.value))}/></label>;
  const number=(label:string,value:number,unit:string,change:(v:number)=>void)=><label className="kp-input"><span>{label}</span><div><input type="number" min="0.1" step="0.1" value={value} onChange={e=>{const v=Number(e.target.value);if(Number.isFinite(v)&&v>0)change(v);}}/><em>{unit}</em></div></label>;
  return <main className="kp-page">
    <header className="kp-topbar"><div className="kp-brand"><span className="kp-logo">FS</span><div><div>FIELDSCOPE <span>LAB</span></div><small>RECO KIT · COVERAGE PLANNER</small></div></div><div className="kp-top-actions"><span className="kp-status"><i/> Live Vorschau</span><button onClick={()=>setS(original)}>Zurücksetzen</button></div></header>
    <section className="kp-heading"><div><p className="kp-eyebrow">KAMERA-SIMULATOR</p><h1>Sieh, was deine Kameras sehen.</h1><p>Positioniere das Reco Kit in der Halle und prüfe Bildfeld, Court-Abdeckung und tote Winkel.</p></div><div className="kp-coverage"><span>Court abgedeckt</span><strong>{percent}<small>%</small></strong><div><i style={{width:`${percent}%`}}/></div><em>Modellschätzung · Bodenebene</em></div></section>
    <section className="kp-workspace"><div className="kp-viewport"><canvas ref={canvas} aria-label="Interaktive 3D-Ansicht" onPointerDown={e=>{setDrag({x:e.clientX,y:e.clientY});e.currentTarget.setPointerCapture(e.pointerId);}} onPointerMove={e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;setDrag({x:e.clientX,y:e.clientY});setView(v=>({...v,yaw:v.yaw+dx*.006,tilt:Math.max(.12,Math.min(1.05,v.tilt+dy*.004))}));}} onPointerUp={()=>setDrag(null)} onPointerCancel={()=>setDrag(null)} onWheel={e=>setView(v=>({...v,zoom:Math.max(.65,Math.min(1.7,v.zoom-e.deltaY*.001))}))}/><div className="kp-view-tag">3D-ANSICHT <span>· Ziehen zum Drehen</span></div><div className="kp-legend"><span><i className="kp-blue"/> Kamera A</span><span><i className="kp-amber"/> Kamera B</span><span><i style={{background:"#62b7a6"}}/> Überlappung</span></div><div className="kp-cam-tag">DOPPEL-KAMERA · {s.baseline.toFixed(2)} M BASIS</div></div>
      <aside className="kp-panel"><div className="kp-panel-head"><div><p className="kp-eyebrow">SIMULATION</p><h2>Hallensetup</h2></div><span className="kp-live-dot"/></div>
        <section className="kp-group"><h3>Halle & Spielfeld <span>01</span></h3><div className="kp-pair">{number('Hallenlänge',s.hallLength,'m',v=>setS({...s,hallLength:Math.max(s.length,v)}))}{number('Hallenbreite',s.hallWidth,'m',v=>setS({...s,hallWidth:Math.max(s.width,v)}))}</div><div className="kp-pair">{number('Hallenhöhe',s.hallHeight,'m',v=>setS({...s,hallHeight:Math.max(.5,v),height:Math.min(s.height,Math.max(.5,v))}))}<div className="kp-check"><span>Linien & Körbe</span><b>FIBA · Vollfeld</b></div></div><div className="kp-pair">{number('Spielfeldlänge',s.length,'m',v=>setS({...s,length:v,hallLength:Math.max(v,s.hallLength)}))}{number('Spielfeldbreite',s.width,'m',v=>setS({...s,width:v,x:v/2+s.x-s.width/2,hallWidth:Math.max(v,s.hallWidth)}))}</div></section>
        <section className="kp-group"><h3>Position am Spielfeld</h3>
        <p className="kp-help">Auf der rechten Seitenlinie, Blick quer über das Feld. Versatz 0 = Mittellinie.</p>
        {slider('Versatz zur Mittellinie',s.y,-s.length/2,s.length/2,.1,'m',v=>setS({...s,y:v}))}
        {slider('Abstand zur Seitenlinie',s.x-s.width/2,0,10,.1,'m',v=>setS({...s,x:s.width/2+v,hallWidth:Math.max(s.hallWidth,s.width+2*v+1)}))}
        {slider('Höhe über Boden',s.height,.5,s.hallHeight,.1,'m',v=>setS({...s,height:v}))}</section>
        <section className="kp-group"><h3>Ausrichtung der Kameras</h3>
        {slider('Abstand zueinander',s.baseline,.05,1,.01,'m',v=>setS({...s,baseline:v,cameras:[{...s.cameras[0],offset:-v/2},{...s.cameras[1],offset:v/2}]}))}
        {slider('Winkel zueinander',s.cameras[1].yaw-s.cameras[0].yaw,0,160,1,'°',v=>setS({...s,cameras:[{...s.cameras[0],yaw:-90-v/2},{...s.cameras[1],yaw:-90+v/2}]}))}
        {slider('Winkel nach unten',s.pitch,0,85,1,'°',v=>setS({...s,pitch:v,cameras:s.cameras.map(cam=>({...cam,pitch:v})) as [Cam,Cam]}))}
        <p className="kp-help">Beide Kameras schwenken symmetrisch auseinander. 0° = parallel. Die Neigung gilt für beide.</p></section>
        <section className="kp-group kp-optics"><div className="kp-optics-head"><h3>Objektive <span>03</span></h3><span>2 MODULE</span></div>{s.cameras.map((cam,i)=><div className="kp-lens" key={cam.id}><div className="kp-lens-title"><span className={`kp-lens-icon ${i?'amber':'blue'}`}>◉</span><div><b>Kamera {cam.id}</b><small>{cam.profile}</small></div><label className="kp-import">Profil laden<input type="file" accept=".json,.gyroflow" onChange={e=>importProfile(i,e.target.files?.[0])}/></label></div><div className="kp-pair kp-lens-fields">{number('Brennweite',cam.focal,'mm',v=>setCam(i,'focal',v))}{number('Sensorbreite',cam.sensorWidth,'mm',v=>setCam(i,'sensorWidth',v))}</div><div className="kp-lens-foot"><span>Horizontaler Bildwinkel</span><b>{fovs[i]}°</b></div></div>)}</section>
        <div className="kp-note"><span>ⓘ</span><p>Die Vorschau berechnet die Bodenabdeckung. Linsenverzeichnung, Stützen und weitere Hallenhindernisse sind noch nicht Teil des Modells.</p></div>
      </aside>
    </section>
    <section className="kp-previews">
      <header><h2>Was die Kameras erfassen</h2><p>{stats.total}% des Bodens sichtbar · {stats.overlap}% des gesamten Spielfeldbodens in beiden Kameras</p></header>
      <div className="kp-camera-pair"><figure><figcaption>Kamera A <span>Perspektivisch</span></figcaption><CameraPreview s={s} mode="A"/></figure><figure><figcaption>Kamera B <span>Perspektivisch</span></figcaption><CameraPreview s={s} mode="B"/></figure></div>
      <figure><figcaption>Zusammengesetztes Panorama <span>200° × 100° · schematisch</span></figcaption><CameraPreview s={s} mode="stitch"/></figure>
      <p className="kp-help">Blau: nur A · Orange: nur B · Türkis: Überlappung · Dunkel: nicht erfasst. Das Panorama projiziert den Boden auf einen gemeinsamen virtuellen Blickpunkt. Es zeigt eine mögliche Bildaufteilung, kein fertig gestitchtes Videobild. Spieler, Parallaxe und Linsenverzeichnung sind hier nicht simuliert.</p>
    </section><footer className="kp-footer"><span>FIELDSCOPE · RECO KIT SIMULATOR</span><span>FIBA COURT TEMPLATE <i>·</i> {s.length} × {s.width} M</span></footer>
  </main>;
}
