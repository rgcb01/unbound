import {useState,lazy,Suspense} from 'react'
import {newSession,applyAction,isAvailable,blockedReason,actionCosts,inventoryAction,canStartEncounter,startEncounter,playCombat,finishEncounter,type Session,type Action} from '../engine/session'
import {DEFAULT_BACKGROUND} from '../engine/background'
import {scenes} from '../content/demo'
import {InventoryPanel} from './InventoryPanel'
import {CheckDisplay} from './DiceLab'
const CombatPanel=lazy(()=>import('./CombatPanel').then(m=>({default:m.CombatPanel})))
const labels=['Escape Helgen','Reach Riverwood','Investigate the Bleak Falls survey ruin','Recover the seal','Return and report'] as const
const prologueScenes=['holding','hearing','courtyard','raiderParley','infirmary','supply','sluice','watchtower','woodland']
export function journeyProgress(s:Session){
 const f=s.world.flags,archive=s.scene.startsWith('archive'),escaped=f.some(x=>x==='escapedRoad'||x==='escapedWater'||x==='escapedTower')
 const village=f.includes('reachedVillage')||f.includes('archiveOffered')||archive||['village','steward','smithy','inn','eastRoad','tollhouse','keeper','store'].includes(s.scene)
 const accepted=f.includes('archiveAccepted'),recovered=f.includes('archiveRecovered'),complete=f.includes('archiveClaimed')
 const step=complete?5:recovered?4:accepted||archive?3:village?2:escaped||!prologueScenes.includes(s.scene)?1:0
 const objective=complete?'First journey complete. You can continue exploring.':step===0?'Find a way out of the flooded garrison.':step===1?'Follow the river or explore the roads to find Riverwood.':step===2?'Visit Ilen and prepare for the floodgate expedition.':step===3?'Find the calibration seal inside the Bleak Falls survey ruin.':f.includes('archiveDelivered')?'Collect Ilen’s payment.':'Bring the seal back to Ilen.'
 return {step,objective,complete,escaped,village,accepted,recovered}
}
export function JourneyProgress({session:s}:{session:Session}){
 const p=journeyProgress(s)
 return <section className="journey-progress" aria-label="First journey progress"><div className="journey-progress-head"><strong>First journey</strong><small>{p.complete?'Complete':(p.step+1)+' / '+labels.length}</small></div><div className="journey-track" aria-hidden="true">{labels.map((label,i)=><span title={label} key={label} className={i<p.step?'done':i===p.step?'current':''}/>)}</div><p>{p.objective}</p></section>
}
export function JourneySummary({session:s}:{session:Session}){
 const f=s.world.flags
 if(!journeyProgress(s).complete||s.scene!=='steward')return null
 const route=f.includes('choseImperial')?'Imperial patrol':f.includes('choseStormcloak')?'Stormcloak trail':f.includes('choseIndependent')?'Independent escape':f.includes('escapedWater')?'Maintenance channel':f.includes('escapedTower')?'Signal tower':f.includes('escapedRoad')?'Maintenance road or bridge':'Free start'
 const evac=f.includes('skirmishWon')?'Fought':f.includes('skirmishParley')?'Negotiated':f.includes('skirmishIntimidated')?'Intimidated':f.includes('skirmishBypass')?'Guided to safety':f.includes('skirmishBarter')?'Traded':f.includes('skirmishHealed')?'Provided first aid':f.includes('skirmishRetreated')?'Withdrew':'Not confronted'
 const guard=f.includes('archiveGuardDefeated')?'Defeated':f.includes('archiveGuardParley')?'Negotiated':f.includes('archiveGuardSneak')?'Bypassed':'Unrecorded'
 const warden=f.includes('wardenDefeated')?'Defeated':f.includes('wardenDormant')?'Powered down':'Earlier archive exploration'
 return <section className="journey-summary" aria-label="First journey completed"><h2>First journey complete</h2><p>The calibration seal has been returned, and Riverwood can restore its floodgate. Your story continues.</p><dl><div><dt>Escape route</dt><dd>{route}</dd></div><div><dt>Evacuation confrontation</dt><dd>{evac}</dd></div><div><dt>Survivor rescued</dt><dd>{f.includes('rescuedWorker')?'Yes':'No'}</dd></div><div><dt>Archive scavengers</dt><dd>{guard}</dd></div><div><dt>Bronze sentinel</dt><dd>{warden}</dd></div><div><dt>Secret alcove</dt><dd>{f.includes('archiveSecret')?'Discovered':'Not discovered'}</dd></div><div><dt>Contract reward</dt><dd>35 coins</dd></div></dl></section>
}
export function slicePreset(preset:'start'|'village'|'warden'|'complete'|'failure'):Session{
 let s=newSession('Journey tester','heartlander',DEFAULT_BACKGROUND,[],'none','none','prologue')
 const step=(label:string,face=20)=>{const a=scenes[s.scene].actions.find(x=>x.label===label);if(!a)throw Error('Missing journey action '+label);s=applyAction(s,a,()=>face)}
 if(preset==='start')return s
 const fail=preset==='failure'
 step('Help the injured traveler');step('Attend the hearing');step('Explain your origin and ask for release',fail?1:20)
 if(fail)step('Cross the unstable main bridge',1)
 step('Search the infirmary for survivors');step('Fetch the evacuation crew');step('Search the supply room')
 s=inventoryAction(s,{kind:'search',container:'garrison'},()=>1);s=inventoryAction(s,{kind:'take',container:'garrison',item:'Iron dagger'});s=inventoryAction(s,{kind:'equip',item:'Iron dagger'})
 s=inventoryAction(s,{kind:'take',container:'garrison',item:'Padded vest'});s=inventoryAction(s,{kind:'equip',item:'Padded vest'})
 step('Return to the courtyard');step('Take the long maintenance road');step('Follow the river to Riverwood')
 if(preset==='village')return s
 step('Visit the mill foreman');step('Report the garrison flood');step('Accept the floodgate contract');step('Return to the village square')
 step('Enter the Copper Kettle inn');step('Rent a bed and rest');step('Return to the village square')
 step('Follow the old floodway trail');step('Approach the Bleak Falls survey ruin');step('Study the survey sketch')
 if(fail){step('Enter the inspection corridor');step('Examine the pressure mechanism');step('Disarm the pressure plate',1);step('Walk through the cleared corridor');step('Negotiate passage with the scavengers',1);step('Slip behind the surveying crates',1);step('Retreat to the service tunnel')}
 else step('Follow the dry service tunnel')
 step('Copy the regulating diagram');step('Crawl through the service bypass')
 if(fail)step('Turn outlet, intake, reservoir')
 step('Turn intake, reservoir, outlet')
 if(preset==='warden')return s
 if(fail)step('Disrupt the sentinel’s arcane relay',1)
 step('Inspect the sentinel’s control plaque');step('Drain the sentinel’s pressure core');step('Recover the calibration seal')
 step('Use the survey sketch to locate the alcove');step('Enter the concealed alcove')
 s=inventoryAction(s,{kind:'search',container:'archiveSecret'},()=>1);s=inventoryAction(s,{kind:'take',container:'archiveSecret',item:'Engineer’s brooch'})
 step('Return to the regulating chamber');step('Take the emergency exit to the entrance');step('Leave the archive');step('Return to Riverwood from the floodway');step('Visit the mill foreman');step('Deliver the calibration seal');step('Collect the floodgate payment')
 return s
}
export function FirstJourneyLab(){
 const [preset,setPreset]=useState<'start'|'village'|'warden'|'complete'|'failure'>('start'),[s,setS]=useState<Session|null>(null),[die,setDie]=useState('random'),[error,setError]=useState('')
 const source=die==='random'?undefined:(sides:number)=>Math.min(sides,Number(die))
 const run=(next:()=>Session)=>{try{setS(next());setError('')}catch(e){setError((e as Error).message)}}
 const scene=s?scenes[s.scene]:null
 return <section id="first-journey-lab" className="tactical-lab" aria-label="First journey laboratory"><h2>First journey laboratory</h2><p>Play the entire slice or load a checkpoint constructed from real actions. The saved journey is unchanged.</p><div className="tactical-controls"><label>Journey checkpoint<select value={preset} onChange={e=>setPreset(e.target.value as typeof preset)}>{[['start','Detention / full playthrough'],['village','Arrival with starter equipment'],['warden','Final encounter'],['complete','Completed without combat'],['failure','Completed after failed checks']].map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label><label>Journey dice<select value={die} onChange={e=>setDie(e.target.value)}><option value="random">Random</option><option value="1">Fixed low</option><option value="20">Fixed high</option></select></label><button onClick={()=>run(()=>slicePreset(preset))}>Load journey checkpoint</button></div>{error&&<p role="alert">{error}</p>}{s&&<><JourneyProgress session={s}/>{s.combat?<Suspense fallback={<p>Loading encounter…</p>}><CombatPanel session={s} onAction={a=>setS(playCombat(s,a,source))} onFinish={()=>setS(finishEncounter(s))}/></Suspense>:<div className="lab-grid"><article><h3>{scene!.title}</h3><p>{scene!.describe?.(s.world)??scene!.text}</p><p className="scene-event">{s.journal.at(-1)}</p><div className="choices">{scene!.actions.filter(a=>isAvailable(s,a)).map(a=><button key={a.label} disabled={!!blockedReason(s,a)} onClick={()=>run(()=>applyAction(s,a,source))}>{a.label}<small>{actionCosts(s,a).minutes} min</small></button>)}</div>{canStartEncounter(s)&&<button onClick={()=>run(()=>startEncounter(s,source))}>Start tactical encounter</button>}<JourneySummary session={s}/></article><article><InventoryPanel session={s} title="Journey test inventory" onAction={a=>run(()=>inventoryAction(s,a,source))}/>{s.rolls.length>0&&<CheckDisplay result={s.rolls.at(-1)!.check}/>}</article></div>}</>}</section>
}
