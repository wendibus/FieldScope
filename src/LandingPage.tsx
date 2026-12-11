import { useState } from 'react';
import { courtLines, presets } from './sports';
import type { Sport } from './geometry';
import './landing.css';
const repository='https://github.com/wendibus/FieldScope';
const planner=`${import.meta.env.BASE_URL}planner.html?lang=en`;
function FieldIllustration({sport}:{sport:Sport}){
 const {length,width}=presets[sport],scale=Math.min(570/length,265/width);
 return <svg viewBox="0 0 760 490" role="img" aria-label={`${sport} field with two illustrative overlapping camera views`}>
  <defs><clipPath id="field-clip"><rect x={-length/2} y={-width/2} width={length} height={width}/></clipPath></defs>
  <g transform={`translate(380 205) rotate(-12) scale(${scale})`}>
   <rect x={-length/2-1.6} y={-width/2-1.6} width={length+3.2} height={width+3.2} rx={.5} fill="#d5e3e9"/>
   <rect x={-length/2} y={-width/2} width={length} height={width} fill="#afc4ce"/>
   <g clipPath="url(#field-clip)"><path d={`M 0 ${width/2+3} L ${-length} ${-width} L ${length*.16} ${-width} Z`} fill="#80b6d8"/><path d={`M 0 ${width/2+3} L ${-length*.16} ${-width} L ${length} ${-width} Z`} fill="#e6b278"/><path d={`M 0 ${width/2+3} L ${-length*.16} ${-width} L ${length*.16} ${-width} Z`} fill="#79bcae"/></g>
   {courtLines(length,width,sport).map((points,i)=><polyline key={i} points={points.map(p=>`${p.y},${p.x}`).join(' ')} fill="none" stroke="white" strokeWidth={1.6/scale}/>)}
   <path d={`M 0 ${width/2+3} L ${-length*.4} ${-width/2} M 0 ${width/2+3} L ${length*.4} ${-width/2}`} fill="none" stroke="#34546b" strokeDasharray={`${4/scale} ${4/scale}`} strokeWidth={1/scale}/>
   <g transform={`translate(0 ${width/2+3}) scale(${1/scale})`}><rect x="-28" y="-11" width="56" height="22" rx="8" fill="#18344b"/><circle cx="-13" r="6" fill="#80b6d8"/><circle cx="13" r="6" fill="#e6b278"/></g>
  </g>
  <text x="380" y="431" textAnchor="middle" fill="#18344b" fontSize="16" fontWeight="600">Two cameras. One shared view.</text>
  <text x="380" y="458" textAnchor="middle" fill="#607789" fontSize="12">Illustration · explore your actual setup in the planner</text>
 </svg>;
}
export function LandingPage(){
 const [sport,setSport]=useState<Sport>('basketball');
 const names:Record<Sport,string>={basketball:'Basketball',futsal:'Futsal',football:'Football'};
 return <div className="site">
  <a className="site-skip" href="#content">Skip to content</a>
  <header className="site-nav"><a href={import.meta.env.BASE_URL} className="site-brand"><span className="site-symbol" aria-hidden="true">◉◉</span>fieldscope</a><nav aria-label="Main navigation"><a href="#how-it-works">How it works</a><a href={repository}>GitHub</a><a className="site-button compact" href={planner}>Open Planner</a></nav></header>
  <main id="content">
   <section className="site-hero"><div className="site-intro"><p className="site-kicker">A camera planner for the whole field</p><h1>Find your view.<br/>Before you mount.</h1><p className="site-lead">Where should the cameras go? Which lens fits the field? Plan your two-camera setup, explore the overlap, and see the view before you install.</p><div className="site-actions"><a className="site-button" href={planner}>Open Planner <span aria-hidden="true">↗</span></a><a className="site-text-link" href={`${repository}#readme`}>Read the guide</a></div><p className="site-small">Free & open source. Runs in your browser. No sign-up.</p></div>
   <div className="site-demo"><div className="site-sports" role="group" aria-label="Preview a sport">{(Object.keys(names) as Sport[]).map(id=><button key={id} aria-pressed={sport===id} onClick={()=>setSport(id)}>{names[id]}</button>)}</div><FieldIllustration sport={sport}/><div className="site-demo-bottom"><span>{presets[sport].length} × {presets[sport].width} m preset</span><span><i className="dot blue"/> A <i className="dot amber"/> B <i className="dot teal"/> Overlap</span></div></div></section>
   <section className="site-context" aria-label="Project overview"><p>Built for <strong>two-camera sports recording</strong></p><p>Basketball · Futsal · Football</p><p>Deutsch · English · Español</p></section>
   <section className="site-workflow" id="how-it-works"><div className="site-section-heading"><h2>From an empty field<br/>to a camera plan.</h2><p>Set the dimensions you know. Explore the decisions you still need to make.</p></div><ol><li><span>01</span><h3>Choose your field</h3><p>Start with basketball, futsal or football. Adjust field dimensions, hall size and mounting height to match your venue.</p></li><li><span>02</span><h3>Match your cameras</h3><p>Enter focal length and sensor dimensions for each lens. Set camera spacing and the horizontal overlap you want.</p></li><li><span>03</span><h3>Explore the view</h3><p>Compare both camera views and a schematic panorama. Use the magic wand to search for a position or direction within your limits.</p></li></ol></section>
   <section className="site-details"><div><h2>Made to experiment.<br/>Built in the open.</h2><p>Compare placements without moving a tripod. Human scale figures, sports equipment and indoor geometry help you judge the view.</p><p>Your setup is saved in this browser. Imported profiles are processed locally. fieldscope does not upload your planning data.</p><a className="site-text-link" href={`${repository}/issues`}>Report an issue or suggest an improvement</a></div><aside><h3>A planning model, not a calibration tool.</h3><p>Coverage is estimated on the ground plane. The panorama is a shared virtual viewpoint; it does not simulate real stitching, lens distortion, parallax or moving players.</p><p>The optimizer searches for ground coverage within your constraints. Always verify the result with your real cameras.</p></aside></section>
   <section className="site-start"><div><h2>Bring your next setup into view.</h2><p>Pick a field and start exploring.</p></div><a className="site-button" href={planner}>Open Planner <span aria-hidden="true">↗</span></a></section>
  </main>
  <footer className="site-footer"><div><strong>fieldscope</strong><p>An independent planning tool for Reco camera setups.</p></div><div><a href={repository}>Source code</a><a href={`${import.meta.env.BASE_URL}LICENSE.txt`}>AGPL-3.0-only</a><a href={`${repository}#run-locally`}>Run locally</a></div><small>© 2026 fieldscope contributors. No warranty. Website hosted on GitHub Pages.</small></footer>
 </div>;
}
