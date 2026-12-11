import type { Setup } from './geometry';
import type { Limits } from './planner';
export const planningKey='fieldscope-planning-v1';
export type SavedPlanning={schema:1;setup:Setup;target:number;limits:Limits};
export function validPlanning(value:unknown):value is SavedPlanning{
 if(!value||typeof value!=='object')return false;
 const v=value as SavedPlanning,s=v.setup,l=v.limits;
 if(v.schema!==1||!s||!l||!Number.isFinite(v.target)||v.target<0||v.target>100)return false;
 if(!['basketball','futsal','football','handball','americanFootball','rugby'].includes(s.sport??''))return false;
 for(const key of ['length','width','hallLength','hallWidth','hallHeight','height','baseline'] as const)if(!Number.isFinite(s[key])||s[key]<=0||s[key]>500)return false;
 for(const key of ['x','y','yaw','pitch'] as const)if(!Number.isFinite(s[key])||Math.abs(s[key])>1000)return false;
 if(!Array.isArray(s.cameras)||s.cameras.length!==2)return false;
 for(const c of s.cameras){
  if(!c||typeof c.id!=='string'||typeof c.profile!=='string')return false;
  for(const key of ['focal','sensorWidth','sensorHeight'] as const)if(!Number.isFinite(c[key])||c[key]<=0||c[key]>500)return false;
  for(const key of ['offset','yaw','pitch'] as const)if(!Number.isFinite(c[key])||Math.abs(c[key])>1000)return false;
 }
 return ['distanceMin','distanceMax','offsetMin','offsetMax','heightMin','heightMax'].every(key=>Number.isFinite(l[key as keyof Limits])&&Math.abs(l[key as keyof Limits])<=500);
}
export function readPlanning():SavedPlanning|null{try{const value=JSON.parse(localStorage.getItem(planningKey)??'null');return validPlanning(value)?value:null;}catch{return null;}}
export function savePlanning(value:SavedPlanning){try{localStorage.setItem(planningKey,JSON.stringify(value));return true;}catch{return false;}}
