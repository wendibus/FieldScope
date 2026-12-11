import { isOutdoor, sportIds, sportNames } from './sports.ts';
import { useEffect, useMemo, useRef, useState } from 'react';
import './kamera-planer.css';
import { AutoUpdate } from './AutoUpdate';
import { readPlanning, savePlanning } from './planning-storage';
import { courtLines, setSport, presets } from './sports';
import { angularOverlap, withOverlap, fov, defaultLimits, validLimits, type Limits, type OptimizeMode, type optimize } from './planner';
import { translate, type Language, type Message } from './i18n';
import { scene, hallHit, type Face } from './scene';

import { origin, visible, ray, coverage, radians, type Cam, type Setup, type P3, type Sport } from './geometry';
type P2 = { x: number; y: number };
const original: Setup = {
  sport: 'basketball', length: 28, width: 15, hallLength: 36, hallWidth: 24, hallHeight: 8, x: 8.5, y: 0, height: 3, yaw: -90, pitch: 20, baseline: .13,
  cameras: [
    { id: 'A', offset: -.065, yaw: -115, pitch: 20, focal: 2.8, sensorWidth: 6.4, sensorHeight: 4.8, profile: '' },
    { id: 'B', offset: .065, yaw: -65, pitch: 20, focal: 2.8, sensorWidth: 6.4, sensorHeight: 4.8, profile: '' },
  ],
};

function project(p: P3, view: { yaw: number; tilt: number; zoom: number }, w: number, h: number): P2 {
  const x = p.x * Math.cos(view.yaw) - p.y * Math.sin(view.yaw);
  const d = p.x * Math.sin(view.yaw) + p.y * Math.cos(view.yaw);
  const v = p.z * Math.cos(view.tilt) + d * Math.sin(view.tilt);
  const f = Math.min(w / 44, h / 38) * view.zoom;
  return { x: w / 2 + x * f, y: h * .62 - v * f };
}
function draw(canvas: HTMLCanvasElement, s: Setup, view: { yaw:number; tilt:number; zoom:number }) {
  const r=canvas.getBoundingClientRect(), dpr=window.devicePixelRatio||1;
  canvas.width=Math.max(1,r.width*dpr); canvas.height=Math.max(1,r.height*dpr);
  const c=canvas.getContext('2d'); if(!c)return; c.scale(dpr,dpr);
  const w=r.width,h=r.height;
  const baseView={...view,zoom:1};
  const bounds=[-1,1].flatMap(x=>[-1,1].flatMap(y=>[0,s.hallHeight].map(z=>project({x:x*s.hallWidth/2,y:y*s.hallLength/2,z},baseView,w,h))));
  const minX=Math.min(...bounds.map(p=>p.x)),maxX=Math.max(...bounds.map(p=>p.x)),minY=Math.min(...bounds.map(p=>p.y)),maxY=Math.max(...bounds.map(p=>p.y));
  const fit=Math.min((w-50)/(maxX-minX),(h-80)/(maxY-minY))*view.zoom*.9;
  const p=(v:P3)=>{const q=project(v,baseView,w,h);return{x:w/2+(q.x-(minX+maxX)/2)*fit,y:h/2+(q.y-(minY+maxY)/2)*fit};};
  const poly=(ps:P3[],fill:string,stroke?:string)=>{const q=ps.map(p);c.beginPath();c.moveTo(q[0].x,q[0].y);q.slice(1).forEach(v=>c.lineTo(v.x,v.y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}};
  const line=(ps:P3[],color:string,width=1)=>{const q=ps.map(p);c.beginPath();c.moveTo(q[0].x,q[0].y);q.slice(1).forEach(v=>c.lineTo(v.x,v.y));c.strokeStyle=color;c.lineWidth=width;c.stroke();};
  const L=s.length/2,W=s.width/2;
  const hallL=s.hallLength/2,hallW=s.hallWidth/2;
  poly([{x:-hallW,y:-hallL,z:0},{x:hallW,y:-hallL,z:0},{x:hallW,y:hallL,z:0},{x:-hallW,y:hallL,z:0}],'#d9d9d1');
  if(!isOutdoor(s.sport)){
  // Cutaway: only the two far walls are solid; the roof remains a frame.
  const farX=Math.sin(view.yaw)>=0?hallW:-hallW,farY=Math.cos(view.yaw)>=0?hallL:-hallL;
  poly([{x:farX,y:-hallL,z:0},{x:farX,y:hallL,z:0},{x:farX,y:hallL,z:s.hallHeight},{x:farX,y:-hallL,z:s.hallHeight}],'#b8c8cf','#91a7b3');
  poly([{x:-hallW,y:farY,z:0},{x:hallW,y:farY,z:0},{x:hallW,y:farY,z:s.hallHeight},{x:-hallW,y:farY,z:s.hallHeight}],'#ced9dc','#91a7b3');
  line([{x:-hallW,y:-hallL,z:s.hallHeight},{x:hallW,y:-hallL,z:s.hallHeight},{x:hallW,y:hallL,z:s.hallHeight},{x:-hallW,y:hallL,z:s.hallHeight},{x:-hallW,y:-hallL,z:s.hallHeight}],'#849ba7',1);
  }
  poly([{x:-W,y:-L,z:.02},{x:W,y:-L,z:.02},{x:W,y:L,z:.02},{x:-W,y:L,z:.02}],isOutdoor(s.sport)?'#4c824e':s.sport==='futsal'?'#448ca4':'#c9894b');
  const origins=s.cameras.map(cam=>origin(s,cam));
  const n=65;
  for(let ix=0;ix<n;ix++)for(let iy=0;iy<n;iy++){
    const x=-W+ix*s.width/n,y=-L+iy*s.length/n;
    const flags=s.cameras.map((cam,i)=>visible(cam,origins[i],{x:x+s.width/n/2,y:y+s.length/n/2,z:0}));
    if(flags.some(Boolean))poly([{x,y,z:.03},{x:x+s.width/n,y,z:.03},{x:x+s.width/n,y:y+s.length/n,z:.03},{x,y:y+s.length/n,z:.03}],flags.every(Boolean)?'#62b7a6':flags[0]?'#75a7c7':'#dfa466');
  }
  line([{x:s.x,y:s.y,z:0},{x:s.x,y:s.y,z:s.height}],'#273b48',3);
  line([{x:W,y:s.y,z:.06},{x:s.x,y:s.y,z:.06}],'#273b48',2);
  courtLines(s.length,s.width,s.sport).forEach(v=>line(v,'rgba(255,255,255,.95)',1.55));
  const faces=scene(s).sort((a,b)=>{
    const depth=(f:Face)=>f.points.reduce((sum,p)=>sum+p.x*Math.sin(view.yaw)+p.y*Math.cos(view.yaw),0)/f.points.length;
    return depth(b)-depth(a);
  });
  faces.forEach(f=>poly(f.points,f.color));
  line(s.cameras.map(cam=>origin(s,cam)),'#273b48',4);
  s.cameras.forEach((cam,i)=>{const o=origin(s,cam),q=p(o);line([o,{x:o.x+Math.sin(cam.yaw*Math.PI/180)*2,y:o.y+Math.cos(cam.yaw*Math.PI/180)*2,z:o.z-Math.tan(cam.pitch*Math.PI/180)*2}],i?'#ed9850':'#3d9bea',2);c.beginPath();c.arc(q.x,q.y,7,0,Math.PI*2);c.fillStyle=i?'#ed9850':'#3d9bea';c.fill();c.strokeStyle='white';c.lineWidth=2;c.stroke();c.fillStyle='#23303c';c.font='700 10px system-ui';c.textAlign='left';c.fillText(`CAM ${cam.id}`,q.x+10,q.y+(i?14:-10));});
}
function CameraPreview({s, mode,label}:{s:Setup;mode:'A'|'B'|'stitch';label:string}) {
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const canvas=ref.current;if(!canvas)return;const ctx=canvas.getContext('2d');if(!ctx)return;
  const w=mode==='stitch'?900:450,h=300;canvas.width=w;canvas.height=h;
  const img=ctx.createImageData(w,h),cam=s.cameras[mode==='B'?1:0],o=mode==='stitch'?{x:s.x,y:s.y,z:s.height}:origin(s,cam);
  const origins=s.cameras.map(c=>origin(s,c));
  const markings=courtLines(s.length,s.width,s.sport).flatMap(points=>points.slice(1).map((b,i)=>[points[i],b]));
  for(let py=0;py<h;py++)for(let px=0;px<w;px++){
   let r:P3;
   if(mode==='stitch') {const a=radians(s.yaw+(px/w-.5)*200),b=radians(s.pitch+(py/h-.5)*100);r={x:Math.sin(a)*Math.cos(b),y:Math.cos(a)*Math.cos(b),z:-Math.sin(b)};}
   else r=ray(cam,2*(px+.5)/w-1,1-2*(py+.5)/h);
   const hit=hallHit(s,o,r),p=hit?.point;let color=isOutdoor(s.sport)?[181,213,230]:[57,66,74];
   if(p&&hit){
    const flags=s.cameras.map((c,i)=>visible(c,origins[i],p));
    if(hit.surface==='ceiling'){
      color=[231,235,229];
      if(Math.abs(p.y/4-Math.round(p.y/4))<.035)color=[116,137,148];
      if(Math.abs(Math.abs(p.x)-s.hallWidth*.28)<.18&&Math.abs(p.y%4)<1.1)color=[255,255,247];
    }else if(hit.surface==='wall'){
      color=p.z<2?[118,151,164]:[202,215,218];
      const along=Math.abs(p.x)>s.hallWidth/2-.01?p.y:p.x;
      if(Math.abs(along/4-Math.round(along/4))<.015)color=[140,161,171];
      if(p.z>3.7&&p.z<Math.min(5.7,s.hallHeight-.5)&&Math.abs(along%4)<1.45)color=[164,195,210];
      if(p.z<.12)color=[61,81,92];
    }else{
      color=[178,185,179];
      if(Math.abs(p.x)<=s.width/2&&Math.abs(p.y)<=s.length/2){
        color=isOutdoor(s.sport)?[72,126,69]:s.sport==='futsal'?[60,135,156]:[192,143,89];
        if(mode==='stitch')color=flags.every(Boolean)?[91,166,150]:flags[0]?[110,158,190]:[210,154,91];
        const onLine=markings.some(([a,b])=>{const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy,t=len?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/len)):0;return (p.x-a.x-t*dx)**2+(p.y-a.y-t*dy)**2<.05**2;});
        if(onLine)color=[247,245,232];
      }
    }
    if(mode==='stitch'&&!flags.some(Boolean))color=[57,66,74];
   }
   const at=(py*w+px)*4;img.data.set([...color,255],at);
  }
  ctx.putImageData(img,0,0);
  const a=radians(cam.yaw),b=radians(cam.pitch);
  const forward=(p:P3)=>{const dx=p.x-o.x,dy=p.y-o.y,dz=p.z-o.z;return (dx*Math.sin(a)+dy*Math.cos(a))*Math.cos(b)-dz*Math.sin(b);};
  const projectPoint=(p:P3):P2=>{
    const dx=p.x-o.x,dy=p.y-o.y,dz=p.z-o.z;
    if(mode==='stitch'){
      let angle=Math.atan2(dx,dy)-radians(s.yaw);while(angle>Math.PI)angle-=2*Math.PI;while(angle< -Math.PI)angle+=2*Math.PI;
      return {x:(.5+angle/radians(200))*w,y:(.5+(Math.atan2(-dz,Math.hypot(dx,dy))-radians(s.pitch))/radians(100))*h};
    }
    const depth=dx*Math.sin(a)+dy*Math.cos(a),f=forward(p);
    return {x:w/2+(dx*Math.cos(a)-dy*Math.sin(a))/f*cam.focal/cam.sensorWidth*w,y:h/2-(dz*Math.cos(b)+depth*Math.sin(b))/f*cam.focal/cam.sensorHeight*h};
  };
  const center=(f:Face)=>f.points.reduce((p,v)=>({x:p.x+v.x/f.points.length,y:p.y+v.y/f.points.length,z:p.z+v.z/f.points.length}),{x:0,y:0,z:0});
  const faces=scene(s).sort((a,b)=>{const distance=(f:Face)=>{const p=center(f);return Math.hypot(p.x-o.x,p.y-o.y,p.z-o.z);};return distance(b)-distance(a);});
  for(const face of faces){
    let points=face.points;
    if(mode!=='stitch'){
      const clipped:P3[]=[];
      points.forEach((p,i)=>{const q=points[(i+1)%points.length],fp=forward(p)-.05,fq=forward(q)-.05;if(fp>=0)clipped.push(p);if((fp>=0)!==(fq>=0)){const t=fp/(fp-fq);clipped.push({x:p.x+t*(q.x-p.x),y:p.y+t*(q.y-p.y),z:p.z+t*(q.z-p.z)});}});
      points=clipped;
    }
    if(points.length<3)continue;
    const projected=points.map(projectPoint);if(projected.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))continue;
    if(mode==='stitch'&&Math.max(...projected.map(p=>p.x))-Math.min(...projected.map(p=>p.x))>w/2)continue;
    const mid=center(face);if(mode==='stitch'&&!s.cameras.some((c,i)=>visible(c,origins[i],mid)))continue;
    ctx.beginPath();ctx.moveTo(projected[0].x,projected[0].y);projected.slice(1).forEach(p=>ctx.lineTo(p.x,p.y));ctx.closePath();ctx.fillStyle=face.color;ctx.fill();
  }

 },[s,mode]);
 return <canvas ref={ref} aria-label={label}/>;
}

function Numeric({label,value,min,max,step=.1,unit='',onChange}:{label:string;value:number;min:number;max:number;step?:number;unit?:string;onChange:(v:number)=>void}){
 const [draft,setDraft]=useState(String(value));
 useEffect(()=>setDraft(String(Number(value.toFixed(3)))),[value]);
 return <label className="kp-input"><span>{label}</span><div><input aria-label={label} type="number" min={min} max={max} step={step} value={draft} onChange={e=>setDraft(e.target.value)} onBlur={()=>{const v=Number(draft);if(draft.trim()&&Number.isFinite(v)){const bounded=Math.max(min,Math.min(max,v));onChange(bounded);setDraft(String(Number(bounded.toFixed(3))));}else setDraft(String(Number(value.toFixed(3))));}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/><em>{unit}</em></div></label>;
}
export function KameraPlanerPage(){
 const [lang,setLang]=useState<Language>(()=>{const requested=new URLSearchParams(window.location.search).get('lang');if(requested==='de'||requested==='en'||requested==='es')return requested;try{const saved=localStorage.getItem('fieldscope-language');return saved==='en'||saved==='es'?saved:'de';}catch{return 'de';}});
 const t=(key:Message)=>translate(lang,key);
 const [restored]=useState(readPlanning);
 const [s,setS]=useState(()=>restored?.setup??withOverlap(original,50)),[target,setTarget]=useState(restored?.target??50);
 const [limits,setLimits]=useState<Limits>(()=>restored?.limits??defaultLimits(original));
 const [saved,setSaved]=useState(false);
 useEffect(()=>{setSaved(savePlanning({schema:1,setup:s,target,limits}));},[s,target,limits]);
 const [busy,setBusy]=useState(false),[error,setError]=useState<Message|null>(null),[suggestion,setSuggestion]=useState<ReturnType<typeof optimize>|null>(null),[previous,setPrevious]=useState<Setup|null>(null);
 const worker=useRef<Worker|null>(null),canvas=useRef<HTMLCanvasElement>(null);
 const [view,setView]=useState({yaw:-.58,tilt:.5,zoom:1.05}),[drag,setDrag]=useState<{x:number;y:number}|null>(null);
 useEffect(()=>{const url=new URL(window.location.href);if(url.searchParams.has('lang')){url.searchParams.set('lang',lang);window.history.replaceState(null,'',url);}document.documentElement.lang=lang;document.title='fieldscope – '+translate(lang,'Camera planning');try{localStorage.setItem('fieldscope-language',lang);}catch{/* Storage is optional. */}},[lang]);
 useEffect(()=>()=>worker.current?.terminate(),[]);
 useEffect(()=>{const el=canvas.current;if(!el)return;const render=()=>draw(el,s,view);render();const ro=new ResizeObserver(render);ro.observe(el);return()=>ro.disconnect();},[s,view]);
 const stats=useMemo(()=>coverage(s),[s]);
 const cancel=()=>{worker.current?.terminate();worker.current=null;setBusy(false);};
 const change=(next:Setup)=>{cancel();setS(next);setSuggestion(null);setError(null);};
 const changeOptics=(index:number,patch:Partial<Cam>)=>{
  const cameras=s.cameras.map((c,i)=>i===index?{...c,...patch}:c) as [Cam,Cam];change(withOverlap({...s,cameras},target));
 };
 const importProfile=(index:number,file?:File)=>{
  if(!file)return;const reader=new FileReader();reader.onerror=()=>setError('Invalid profile: positive image dimensions and camera matrix required.');
  reader.onload=()=>{try{const data=JSON.parse(String(reader.result)),fp=data.fisheye_params??data,matrix=fp.camera_matrix??data.camera_matrix;
   const width=Number(data.width??data.input_width),height=Number(data.height??data.input_height),fx=Number(matrix?.[0]?.[0]),fy=Number(matrix?.[1]?.[1]);
   if(![width,height,fx,fy].every(v=>Number.isFinite(v)&&v>0))throw Error();
   changeOptics(index,{focal:6.4*fx/width,sensorWidth:6.4,sensorHeight:6.4*fx*height/(width*fy),profile:file.name});
  }catch{setError('Invalid profile: positive image dimensions and camera matrix required.');}};reader.readAsText(file);
 };
 const search=(mode:OptimizeMode)=>{
  if(mode==='position'&&!validLimits(limits,s)){setError('Invalid limits: check minimum, maximum, field size and hall height.');return;}
  cancel();setBusy(true);setError(null);setSuggestion(null);
  const w=new Worker(new URL('./optimizer.worker.ts',import.meta.url),{type:'module'});worker.current=w;
  w.onmessage=e=>{if(e.data.error)setError('Search failed. Please try again.');else setSuggestion(e.data.result);cancel();};
  w.onerror=()=>{setError('Search failed. Please try again.');cancel();};w.postMessage({setup:s,mode,limits,target});
 };
 const numeric=(key:Message,value:number,min:number,max:number,unit:string,update:(v:number)=>void,step=.1)=><Numeric label={t(key)} value={value} min={min} max={max} unit={unit} step={step} onChange={update}/>;
 const slider=(key:Message,value:number,min:number,max:number,step:number,unit:string,update:(v:number)=>void)=><div className="kp-adjust">{numeric(key,value,min,max,unit,update,step)}<input aria-label={t(key)+' — '+t('Setup')} type="range" min={min} max={max} step={step} value={value} onChange={e=>update(Number(e.target.value))}/></div>;
 const sport=s.sport??'basketball',outside=isOutdoor(sport);
 const changeSport=(next:Sport)=>{const updated=withOverlap(setSport(s,next),target);change(updated);setLimits(defaultLimits(updated));setPrevious(null);setView({yaw:-.58,tilt:.5,zoom:1.05});};
 const limitPair=(key:Message,minKey:keyof Limits,maxKey:keyof Limits,min:number,max:number)=><div className="kp-limit-row"><span>{t(key)}</span><Numeric label={t(key)+' · '+t('Minimum')} value={limits[minKey]} min={min} max={max} unit="m" onChange={v=>{setLimits({...limits,[minKey]:v});setSuggestion(null);}}/><Numeric label={t(key)+' · '+t('Maximum')} value={limits[maxKey]} min={min} max={max} unit="m" onChange={v=>{setLimits({...limits,[maxKey]:v});setSuggestion(null);}}/></div>;
 return <main className="kp-page">
  <header className="kp-topbar"><a className="kp-brand" href={import.meta.env.BASE_URL}><span className="kp-logo">FS</span><div>fieldscope<small>Camera Planner</small></div></a><div className="kp-top-actions"><label className="kp-language">{t('Language')}<select value={lang} onChange={e=>setLang(e.target.value as Language)}><option value="de">Deutsch</option><option value="en">English</option><option value="es">Español</option></select></label><button onClick={()=>{const next=withOverlap(original,50);change(next);setTarget(50);setLimits(defaultLimits(next));setPrevious(null);setView({yaw:-.58,tilt:.5,zoom:1.05});}}>{t('Reset')}</button></div></header>
  <section className="kp-heading"><div><h1>{t('See what your cameras see.')}</h1><p>{t('Plan placement, optics and overlap for your playing field.')}</p></div><div className="kp-coverage"><span>{t('Field coverage')}</span><strong>{stats.total}<small>%</small></strong><div><i style={{width:`${stats.total}%`}}/></div><em>{t('Estimated ground coverage')}</em></div></section>
  <section className="kp-workspace"><div className="kp-viewport"><canvas ref={canvas} aria-label={t('Interactive 3D view')} onPointerDown={e=>{setDrag({x:e.clientX,y:e.clientY});e.currentTarget.setPointerCapture(e.pointerId);}} onPointerMove={e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;setDrag({x:e.clientX,y:e.clientY});setView(v=>({...v,yaw:v.yaw+dx*.006,tilt:Math.max(.12,Math.min(1.05,v.tilt+dy*.004))}));}} onPointerUp={()=>setDrag(null)} onPointerCancel={()=>setDrag(null)} onWheel={e=>setView(v=>({...v,zoom:Math.max(.65,Math.min(1.7,v.zoom-e.deltaY*.001))}))}/><div className="kp-view-tag">{t(outside?'Outdoor field':'Open-roof hall')} <span>· {t('Drag to rotate')}</span></div><button className="kp-view-reset" onClick={()=>setView({yaw:-.58,tilt:.5,zoom:1.05})}>{t('Reset view')}</button><div className="kp-legend"><span><i className="kp-blue"/>{t('Camera A')}</span><span><i className="kp-amber"/>{t('Camera B')}</span><span><i style={{background:'#62b7a6'}}/>{t('Overlap')}</span></div></div>
  <aside className="kp-panel"><fieldset disabled={busy}>
   <section className="kp-group"><h2>{t('Setup')}</h2><label className="kp-select">{t('Sport')}<select value={sport} onChange={e=>changeSport(e.target.value as Sport)}>{sportIds.map(id=><option key={id} value={id}>{t(sportNames[id])} · {presets[id].length} × {presets[id].width} m</option>)}</select></label>
   <h3>{t('Field and venue')}</h3>{(sport==='rugby'||sport==='americanFootball')&&<p className="kp-help">{t(sport==='rugby'?'Total length includes two 10 m in-goal areas.':'Total length includes two 10-yard end zones. NFL-style markings.')}</p>}<div className="kp-pair">{numeric('Field length',s.length,outside?50:sport==='futsal'?25:20,150,'m',v=>change({...s,length:v,y:Math.max(-v/2,Math.min(v/2,s.y)),hallLength:Math.max(v+6,s.hallLength)}))}{numeric('Field width',s.width,outside?30:sport==='futsal'?16:12,100,'m',v=>change({...s,width:v,x:v/2+s.x-s.width/2,hallWidth:Math.max(v+2*(s.x-s.width/2)+1,s.hallWidth)}))}</div>
   {!outside&&<><div className="kp-pair">{numeric('Hall length',s.hallLength,s.length+4,200,'m',v=>change({...s,hallLength:v}))}{numeric('Hall width',s.hallWidth,Math.max(s.width+2,2*s.x+1),200,'m',v=>change({...s,hallWidth:v}))}</div>{numeric('Hall height',s.hallHeight,4,30,'m',v=>change({...s,hallHeight:v,height:Math.min(s.height,v-.1)}))}</>}
   <p className="kp-help">{t('Preset dimensions are editable; markings are schematic.')}</p></section>
   <section className="kp-group"><h3>{t('Camera position')}</h3><p className="kp-help">{t('On the right touchline. Offset 0 is the halfway line.')}</p>
   {slider('Halfway-line offset',s.y,-s.length/2,s.length/2,.1,'m',v=>change({...s,y:v}))}
   {slider('Touchline distance',s.x-s.width/2,0,50,.1,'m',v=>change({...s,x:s.width/2+v,hallWidth:Math.max(s.hallWidth,s.width+2*v+1)}))}
   {slider('Height above ground',s.height,.5,outside?30:s.hallHeight-.1,.1,'m',v=>change({...s,height:v}))}</section>
   <section className="kp-group"><h3>{t('Optics')}</h3><p className="kp-help">{t('Enter focal length directly in millimetres.')}</p>{s.cameras.map((cam,index)=><div className="kp-lens" key={cam.id}><div className="kp-lens-title"><b>{t(index===0?'Camera A':'Camera B')}</b><label className="kp-import">{t('Load profile')}<input type="file" accept=".json,.gyroflow" onChange={e=>importProfile(index,e.target.files?.[0])}/></label></div><p className="kp-help">{cam.profile||t('Manual optics')}</p>
   <Numeric label={t('Focal length')+' '+cam.id} value={cam.focal} min={.1} max={200} unit="mm" onChange={v=>changeOptics(index,{focal:v,profile:''})}/>
   <div className="kp-pair"><Numeric label={t('Sensor width')+' '+cam.id} value={cam.sensorWidth} min={.1} max={100} unit="mm" onChange={v=>changeOptics(index,{sensorWidth:v,profile:''})}/><Numeric label={t('Sensor height')+' '+cam.id} value={cam.sensorHeight} min={.1} max={100} unit="mm" onChange={v=>changeOptics(index,{sensorHeight:v,profile:''})}/></div><div className="kp-lens-foot"><span>{t('Horizontal field of view')}</span><b>{fov(cam).toFixed(1)}°</b></div></div>)}</section>
   <section className="kp-group"><h3>{t('Direction and overlap')}</h3>
   {slider('Target angular overlap',target,0,100,1,'%',v=>{setTarget(v);change(withOverlap(s,v));})}
   <p className="kp-help">{t('Shared horizontal angle divided by the smaller camera field of view. Changing optics keeps this target.')}</p>
   <p className="kp-readout">{t('Actual angular overlap')}: {angularOverlap(s).toFixed(1)}%</p>
   {slider('Module spacing',s.baseline,.05,2,.01,'m',v=>change({...s,baseline:v,cameras:[{...s.cameras[0],offset:-v/2},{...s.cameras[1],offset:v/2}]}))}
   {slider('Angle between cameras',s.cameras[1].yaw-s.cameras[0].yaw,0,(fov(s.cameras[0])+fov(s.cameras[1]))/2,.1,'°',v=>{const next={...s,cameras:[{...s.cameras[0],yaw:s.yaw-v/2},{...s.cameras[1],yaw:s.yaw+v/2}] as [Cam,Cam]};setTarget(angularOverlap(next));change(next);})}
   {slider('Rig direction',s.yaw,-170,-10,1,'°',v=>change(withOverlap(s,target,v)))}
   {slider('Downward tilt',s.pitch,0,85,1,'°',v=>change(withOverlap(s,target,s.yaw,v)))}</section>
   <section className="kp-group kp-wand"><h3>✧ {t('Magic wand')}</h3><p className="kp-help">{t('Position search keeps optics and direction. Direction search keeps position and optics. Both keep your overlap target.')}</p>
   <details><summary>{t('Position search limits')}</summary>{limitPair('Touchline distance','distanceMin','distanceMax',0,50)}{limitPair('Halfway-line offset','offsetMin','offsetMax',-s.length/2,s.length/2)}{limitPair('Height above ground','heightMin','heightMax',.5,outside?30:s.hallHeight-.1)}</details>
   <div className="kp-wand-actions"><button onClick={()=>search('position')}>✧ {t('Find position')}</button><button onClick={()=>search('direction')}>✧ {t('Find direction')}</button></div>
   <p className="kp-help">{t('Bounded grid search, not a guaranteed global optimum. Results estimate ground coverage, not stitching quality.')}</p></section>
  </fieldset>
  {busy&&<div role="status" className="kp-result">{t('Searching…')} <button onClick={cancel}>{t('Cancel')}</button></div>}
  {error&&<p role="alert" className="kp-error">{t(error)}</p>}
  {suggestion&&<div className="kp-result" role="status"><h3>{t('Suggestion')} · {t(suggestion.mode==='position'?'Find position':'Find direction')}</h3><p>{t('Field coverage')}: {suggestion.before.total}% → {suggestion.after.total}%</p><dl>{([['Touchline distance',suggestion.setup.x-s.width/2,'m'],['Halfway-line offset',suggestion.setup.y,'m'],['Height above ground',suggestion.setup.height,'m'],['Rig direction',suggestion.setup.yaw,'°'],['Downward tilt',suggestion.setup.pitch,'°']] as [Message,number,string][]).map(([key,v,unit])=><div key={key}><dt>{t(key)}</dt><dd>{v.toFixed(2)} {unit}</dd></div>)}</dl>{suggestion.after.total<100&&<p>{t('No full coverage found within these constraints.')}</p>}<button onClick={()=>{setPrevious(s);change(suggestion.setup);}}>{t('Apply suggestion')}</button> <button onClick={()=>setSuggestion(null)}>{t('Discard')}</button></div>}
  {previous&&<button className="kp-undo" onClick={()=>{change(previous);setTarget(angularOverlap(previous));setPrevious(null);}}>{t('Undo')}</button>}
  <p className="kp-help">{t('Coverage percentages do not subtract occlusion by people or equipment.')}</p></aside></section>
  <section className="kp-previews"><header><h2>{t('Camera views')}</h2><p>{stats.total}% {t('of the field visible')} · {stats.overlap}% {t('of the field seen by both cameras')}</p></header><div className="kp-camera-pair">{(['A','B'] as const).map(mode=><figure key={mode}><figcaption>{t(mode==='A'?'Camera A':'Camera B')}<span>{t('Perspective')}</span></figcaption><CameraPreview s={s} mode={mode} label={t(mode==='A'?'Camera A':'Camera B')}/></figure>)}</div><figure><figcaption>{t('Combined panorama')}<span>200° × 100° · {t('Schematic')}</span></figcaption><CameraPreview s={s} mode="stitch" label={t('Combined panorama')}/></figure><p className="kp-help">{t('Blue: A only. Orange: B only. Teal: both. Dark: not captured.')} {t('The panorama uses one virtual viewpoint. People are 1.83 m scale figures. Motion, parallax and lens distortion are not simulated.')}</p></section>
  <AutoUpdate lang={lang} busy={busy} saved={saved}/>
  <footer className="kp-footer"><span>© 2026 fieldscope contributors · {t('No warranty. Redistribution under AGPL-3.0-only.')}</span><a href="https://github.com/wendibus/FieldScope">{t('Source code')}</a><a href={`${import.meta.env.BASE_URL}LICENSE.txt`}>{t('License')}</a></footer>
 </main>;
}
