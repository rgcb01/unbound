import {useState} from 'react'
import {applyAction,blockedReason,isAvailable,newSession,type Session} from '../engine/session'
import {DEFAULT_BACKGROUND} from '../engine/background'
import {scenes} from '../content/demo'
import {CheckDisplay} from './DiceLab'
export function prologuePreset(preset:string):Session{
 let s=newSession('Test traveler','heartlander',DEFAULT_BACKGROUND,[],'none','none','prologue')
 const step=(label:string,face=20)=>{s=applyAction(s,scenes[s.scene].actions.find(a=>a.label===label)!,()=>face)}
 if(preset==='holding')return s
 step('Attend the hearing');step('Explain your origin and ask for release',preset==='cleared'?20:1)
 if(preset==='raiders'||preset==='raidersResolved'){step('Approach the raiders blocking the evacuees');if(preset==='raidersResolved')step('Persuade them to let the evacuees pass')}
 if(preset==='imperial')step('Look for Hadvar’s Imperial patrol')
 if(preset==='stormcloak')step('Look for Ralof’s Stormcloak scouts')
 if(preset==='independent')step('Take the long maintenance road')
 if(preset==='bridge'){step('Cross the unstable main bridge',1)}
 if(preset==='channel'){step('Search the supply room');step('Open the maintenance key chest');step('Return to the courtyard');step('Follow the maintenance channel directions')}
 return s
}
export function PrologueLab(){
 const [s,setS]=useState(()=>prologuePreset('holding'))
 const [preset,setPreset]=useState('holding')
 const [face,setFace]=useState('20')
 const scene=scenes[s.scene]
 return <section id="prologue-lab" aria-label="Prologue laboratory"><h2>Prologue laboratory</h2><p>Explore escape routes, dialogue, rescue and failure without modifying the saved journey.</p><div className="lab-grid"><article><label htmlFor="prologue-preset">Prologue scenario</label><select id="prologue-preset" value={preset} onChange={e=>{setPreset(e.target.value);setS(prologuePreset(e.target.value))}}><option value="holding">Detention</option><option value="cleared">Cleared papers</option><option value="bridge">Failed bridge crossing</option><option value="channel">Maintenance key</option><option value="raiders">Evacuation standoff</option><option value="raidersResolved">Negotiated evacuation</option><option value="imperial">Imperial patrol route</option><option value="stormcloak">Stormcloak trail route</option><option value="independent">Independent escape</option></select><label htmlFor="prologue-face">Prologue D20</label><select id="prologue-face" value={face} onChange={e=>setFace(e.target.value)}><option value="1">1 · critical failure</option><option value="10">10 · ordinary roll</option><option value="20">20 · critical success</option><option value="random">Random</option></select><button onClick={()=>{setPreset('holding');setS(prologuePreset('holding'))}}>Reset prologue</button><h3>{scene.title}</h3><p>{scene.speaker}</p><p>{scene.describe?.(s.world)??scene.text}</p><p className="scene-event">{s.journal.at(-1)}</p><div className="choices">{scene.actions.filter(a=>isAvailable(s,a)).map(a=><button key={a.label} disabled={!!blockedReason(s,a)} onClick={()=>setS(applyAction(s,a,face==='random'?undefined:()=>Number(face)))}>{a.label}</button>)}</div></article><article><h3>Consequences</h3><pre>{JSON.stringify({...s.world,trust:{...s.world.trust,imperialOfficer:s.world.trust.elric,injuredTraveler:s.world.trust.mara,elric:undefined,mara:undefined}},null,2)}</pre>{s.rolls.length>0&&<CheckDisplay result={s.rolls.at(-1)!.check}/>}</article></div></section>
}
