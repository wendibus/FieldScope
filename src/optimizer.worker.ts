import { optimize, type Limits, type OptimizeMode } from './planner';
import type { Setup } from './geometry';
self.onmessage=(event:MessageEvent<{setup:Setup;mode:OptimizeMode;limits:Limits;target:number}>)=>{
 try { const {setup,mode,limits,target}=event.data;self.postMessage({result:optimize(setup,mode,limits,target)}); }
 catch { self.postMessage({error:true}); }
};
