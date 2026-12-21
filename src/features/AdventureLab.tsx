import {useState} from 'react'
import {actionCosts,applyAction,blockedReason,isAvailable,newSession,type Session} from '../engine/session'
import {DEFAULT_BACKGROUND} from '../engine/background'
import {scenes} from '../content/demo'
import {archiveObjective} from '../content/archive'
import {questObjective} from '../content/adventure'
import {CheckDisplay} from './DiceLab'
const names={ilen:'Ilen',bera:'Bera',tavin:'Tavin',voss:'Voss',ren:'Ren',mara:'Mara',elric:'Elric'}
export function QuestPanel({session}:{session:Session}){
 const w=session.world
 return <section className="adventure-status"><h3>Current objective</h3>{(session.scene.startsWith('archive')||w.flags.includes('archiveOffered')||w.flags.includes('archiveRecovered'))&&<p>{archiveObjective(w)}</p>}<p>{['holding','hearing'].includes(session.scene)?'Find a way out of detention.':['courtyard','infirmary','supply','sluice','watchtower'].includes(session.scene)?'Escape the flooded garrison.':questObjective(w)}</p>{w.quest!=='unknown'&&<p className="muted">Missing grain · {w.quest}{w.resolution?' · '+w.resolution:''}</p>}{w.flags.includes('clearedPapers')&&<p>Travel papers cleared</p>}{w.flags.includes('rescuedWorker')&&<p>Injured worker rescued</p>}{w.flags.includes('maintenanceKey')&&<p>Access: maintenance key</p>}{w.flags.includes('ledger')&&<p>Evidence: paid toll ledger</p>}{w.flags.includes('repairAdvice')&&<p>Knowledge: old latch</p>}{Object.entries(w.trust).filter(([,v])=>v!==0).map(([n,v])=><p className="muted" key={n}>{names[n as keyof typeof names]} · {v>0?'Trust':'Distrust'} {Math.abs(v)}</p>)}</section>
}
export function scenario(preset:string):Session{
 let s=newSession('Test traveler','heartlander',DEFAULT_BACKGROUND)
 const step=(label:string,face=20)=>{const a=scenes[s.scene].actions.find(a=>a.label===label);if(!a)throw Error('Missing scenario action: '+label);s=applyAction(s,a,()=>face)}
 step('Travel to Riverwood.')
 if(preset==='village')return s
 step('Visit the mill foreman');step('Ask about the missing grain');step('Accept the contract');step('Return to the village square')
 if(preset==='accepted')return s
 if(preset==='reward'){step('Enter the Copper Kettle inn');step('Ask Bera about Ren’s delivery');step('Return to the village square')}
 step('Follow the east road');step('Approach the tollhouse')
 if(preset==='failed'){step('Sneak around the back',1);return s}
 step('Speak with the toll keeper')
 if(preset==='reward'){step('Present Bera’s ledger as evidence');step('Step outside');step('Return to the east road');step('Return to Riverwood');step('Visit the mill foreman')}
 return s
}
export function AdventureLab(){
 const [session,setSession]=useState(()=>scenario('village'))
 const [face,setFace]=useState('20')
 const [preset,setPreset]=useState('village')
 const scene=scenes[session.scene]
 return <section id="adventure-lab" aria-label="Adventure laboratory"><h2>Adventure laboratory</h2><p>Reproduce branching outcomes with fixed dice. No journey save is touched.</p><div className="lab-grid"><article><label htmlFor="adventure-preset">Scenario</label><select id="adventure-preset" value={preset} onChange={e=>{setPreset(e.target.value);setSession(scenario(e.target.value))}}><option value="village">Fresh village</option><option value="accepted">Accepted contract</option><option value="keeper">Keeper dialogue</option><option value="failed">Failed stealth</option><option value="reward">Ready to claim reward</option></select><label htmlFor="adventure-face">D20 face</label><select id="adventure-face" value={face} onChange={e=>setFace(e.target.value)}><option value="1">1 · critical failure</option><option value="10">10 · ordinary roll</option><option value="20">20 · critical success</option><option value="random">Random</option></select><button onClick={()=>{setPreset('village');setSession(scenario('village'))}}>Reset adventure</button><h3>{scene.title}</h3><p>{scene.speaker}</p><p>{scene.describe?.(session.world)??scene.text}</p><p className="scene-event">{session.journal.at(-1)}</p><div className="choices">{scene.actions.filter(a=>isAvailable(session,a)).map(a=><button key={a.label} disabled={!!blockedReason(session,a)} onClick={()=>setSession(applyAction(session,a,face==='random'?undefined:()=>Number(face)))}>{a.label}<small>{actionCosts(session,a).coins? actionCosts(session,a).coins+' coins':''} {blockedReason(session,a)}</small></button>)}</div></article><article><QuestPanel session={session}/><p>Coins: {session.character.coins}</p>{session.rolls.length>0&&<CheckDisplay result={session.rolls.at(-1)!.check}/>}<pre>{JSON.stringify(session.world,null,2)}</pre></article></div></section>
}
