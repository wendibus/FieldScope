import { useEffect, useRef, useState } from 'react';
import { translate, type Language, type Message } from './i18n';
type Status={phase:'idle'|'checking'|'building'|'localChanges'|'error';revision:string};
export function AutoUpdate({lang,busy,saved}:{lang:Language;busy:boolean;saved:boolean}){
 const t=(key:Message)=>translate(lang,key);
 const [status,setStatus]=useState<Status|null>(null),[offline,setOffline]=useState(false),[manual,setManual]=useState(false);
 const lastActivity=useRef(Date.now()),latest=useRef({busy,saved,manual});
 useEffect(()=>{latest.current={busy,saved,manual};},[busy,saved,manual]);
 const refresh=async()=>{
  try{const response=await fetch(__FIELDSCOPE_HOSTED__?`${import.meta.env.BASE_URL}version.json?t=${Date.now()}`:'/__fieldscope/status',{cache:'no-store',signal:AbortSignal.timeout(5000)});if(!response.ok)throw Error();const data=await response.json();const value=__FIELDSCOPE_HOSTED__?{revision:data.revision,phase:'idle'}:data;if(!value||!['idle','checking','building','localChanges','error'].includes(value.phase)||!/^[a-f0-9]{40}$/.test(value.revision))throw Error();setStatus(value);setOffline(false);}catch{setOffline(true);}
 };
 useEffect(()=>{
  if(import.meta.env.DEV)return;
  const activity=()=>{lastActivity.current=Date.now();};
  for(const event of ['pointerdown','keydown','input'])window.addEventListener(event,activity);
  void refresh();const poll=setInterval(()=>void refresh(),15000);
  return()=>{clearInterval(poll);for(const event of ['pointerdown','keydown','input'])window.removeEventListener(event,activity);};
 },[]);
 const available=!!status&&status.revision!==__FIELDSCOPE_REVISION__;
 useEffect(()=>{
  if(!available)return;
  const timer=setInterval(()=>{
   const focused=document.activeElement?.tagName;
   if(latest.current.saved&&!latest.current.busy&&!['INPUT','SELECT','TEXTAREA'].includes(focused??'')&&(latest.current.manual||Date.now()-lastActivity.current>15000)&&document.visibilityState==='visible')window.location.reload();
  },1000);return()=>clearInterval(timer);
 },[available]);
 const check=async()=>{
  if(__FIELDSCOPE_HOSTED__){await refresh();return;}
  try{const response=await fetch('/__fieldscope/check',{method:'POST',headers:{'X-FieldScope-Update':'1'},signal:AbortSignal.timeout(5000)});if(!response.ok)throw Error();await refresh();}catch{setOffline(true);}
 };
 const labels:Record<Status['phase'],Message>={idle:'Up to date',checking:'Checking for updates…',building:'Preparing update…',localChanges:'Updates paused: local code changes',error:'Update failed; previous version remains active'};
 return <section className="kp-updates" aria-label={t('Automatic updates')}>
  <div><b>{t('Automatic updates')}</b><p role="status">{import.meta.env.DEV?t('Development mode. Use npm start for automatic updates.'):offline?t('Update server unavailable'):available?t('New version ready. Reloading after you finish editing.'):status?t(labels[status.phase]):t('Checking for updates…')}</p>
  {!saved&&<p role="alert">{t('Planning cannot be saved locally. Automatic reload is paused.')}</p>}
  </div>
  {!import.meta.env.DEV&&<button onClick={()=>void check()} disabled={status?.phase==='checking'||status?.phase==='building'}>{t('Check for updates')}</button>}
  {available&&<button disabled={busy||!saved} onClick={()=>setManual(true)}>{t('Reload now')}</button>}
 </section>;
}
