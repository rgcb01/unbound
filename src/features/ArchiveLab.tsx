import {useState,lazy,Suspense} from 'react'
import {newSession,applyAction,isAvailable,blockedReason,startEncounter,canStartEncounter,playCombat,finishEncounter,inventoryAction,type Session,type Action,type InventoryAction} from '../engine/session'
import {DEFAULT_BACKGROUND} from '../engine/background'
import {scenes} from '../content/demo'
import {archiveObjective} from '../content/archive'
import {InventoryPanel} from './InventoryPanel'
import {CheckDisplay} from './DiceLab'
const CombatPanel=lazy(()=>import('./CombatPanel').then(m=>({default:m.CombatPanel})))
export function archivePreset(preset:string):Session{
 let s=newSession('Archive tester','heartlander',DEFAULT_BACKGROUND)
 const step=(label:string,face=20)=>{const action=scenes[s.scene].actions.find(a=>a.label===label);if(!action)throw Error('Missing action '+label);s=applyAction(s,action,()=>face)}
 step('Travel to Riverwood.');step('Visit the mill foreman');step('Ask about the damaged floodgate');step('Accept the floodgate contract');step('Return to the village square');step('Follow the old floodway trail');step('Approach the Bleak Falls survey ruin')
 if(preset==='entry')return s
 if(preset==='trap'){step('Enter the inspection corridor');step('Examine the pressure mechanism');step('Disarm the pressure plate',1);return s}
 if(preset==='guard'){step('Enter the inspection corridor');step('Cross along the narrow ledge');return s}
 step('Study the survey sketch');step('Follow the dry service tunnel');step('Copy the regulating diagram');step('Crawl through the service bypass')
 if(preset==='door')return s
 step('Turn intake, reservoir, outlet');if(preset==='warden')return s;step('Inspect the sentinel’s control plaque');step('Drain the sentinel’s pressure core');step('Recover the calibration seal')
 if(preset==='vault')return s
 if(preset==='secret'){step('Use the survey sketch to locate the alcove');step('Enter the concealed alcove');return s}
 step('Take the emergency exit to the entrance');step('Leave the archive');step('Return to Riverwood from the floodway');step('Visit the mill foreman');step('Deliver the calibration seal');return s
}
export function ArchiveLab(){
 const [s,setS]=useState(()=>archivePreset('entry')),[preset,setPreset]=useState('entry'),[face,setFace]=useState('20'),[error,setError]=useState('')
 const source=face==='random'?undefined:(sides:number)=>sides===100?Number(face)*5:Math.min(sides,Number(face))
 const run=(fn:()=>Session)=>{try{setS(fn());setError('')}catch(e){setError((e as Error).message)}}
 const reset=(p=preset)=>{setPreset(p);setS(archivePreset(p));setError('')}
 const scene=scenes[s.scene]
 return <section id="archive-lab" className="tactical-lab" aria-label="Archive laboratory"><h2>Archive laboratory</h2><p>Complete dungeon routes, traps, combat, secrets, inventory and reward. No story save is touched.</p><div className="tactical-controls"><label>Archive scenario<select value={preset} onChange={e=>reset(e.target.value)}>{[['entry','Entrance'],['trap','Failed trap disarm'],['guard','Guard confrontation'],['door','Regulating puzzle'],['warden','Bronze sentinel'],['vault','Seal recovered'],['secret','Secret coffer'],['reward','Ready for payment']].map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label><label>Archive dice<select value={face} onChange={e=>setFace(e.target.value)}><option value="1">1 · low</option><option value="10">10 · middle</option><option value="20">20 · high</option><option value="random">Random</option></select></label><button onClick={()=>reset()}>Reset archive</button></div>{error&&<p role="alert">{error}</p>}{s.combat?<Suspense fallback={<p>Loading encounter…</p>}><CombatPanel session={s} onAction={a=>setS(playCombat(s,a,source))} onFinish={()=>setS(finishEncounter(s))}/></Suspense>:<div className="lab-grid"><article><h3>{scene.title}</h3><p>{scene.describe?.(s.world)??scene.text}</p><p className="scene-event">{s.journal.at(-1)}</p><div className="choices">{scene.actions.filter(a=>isAvailable(s,a)).map(a=><button key={a.label} disabled={!!blockedReason(s,a)} onClick={()=>run(()=>applyAction(s,a,source))}>{a.label}<small>{blockedReason(s,a)}</small></button>)}</div>{canStartEncounter(s)&&<button onClick={()=>run(()=>startEncounter(s,source))}>Start archive encounter</button>}</article><article><p>{archiveObjective(s.world)}</p><p>{s.character.resources.health.current} HP · {s.character.coins} coins</p><InventoryPanel session={s} onAction={(a:InventoryAction)=>run(()=>inventoryAction(s,a,source))} title="Archive test inventory"/>{s.rolls.length>0&&<CheckDisplay result={s.rolls.at(-1)!.check}/>}<pre>{JSON.stringify(s.world.flags,null,2)}</pre></article></div>}</section>
}
