import {useState} from 'react'
import {CONSTELLATIONS,SIGNS,attuneBlocked,dayIndex,signCheck,type SignId} from '../engine/constellation'
import {RESOURCE_IDS,createCharacter,celestialPowerBlocked,activateCelestial,attuneCharacter,adjustResources,type Character,type ResourceId} from '../engine/character'
import {CONTEXTS} from '../engine/ancestry'
import {TRAIT_CONTEXTS,type TraitContext} from '../engine/traits'
import {performCheck,probabilities,type CheckResult} from '../engine/dice'
import {CheckDisplay} from './DiceLab'
import {clock} from '../engine/session'
const powerDescription=(id:SignId):string=>{
 if(id==='none')return 'No active power.'
 const p=SIGNS[id].power
 return p.kind==='restore'?`Restore ${RESOURCE_IDS.filter(r=>p.restore[r]).map(r=>`${p.restore[r]} ${r}`).join(' and ')}.`:`+${p.bonus} to the next ${p.contexts.length?p.contexts.join(' / '):'applicable'} check today.`
}
export function ConstellationPicker({value,onChange,id='constellation'}:{value:SignId;onChange:(sign:SignId)=>void;id?:string}){
 const sign=value==='none'?null:SIGNS[value]
 return <div className="background-picker"><label htmlFor={id}>Constellation</label><select id={id} value={value} onChange={e=>onChange(e.target.value as SignId)}><option value="none">No constellation</option>{(['Guardian','Wandering stars','Veiled star'] as const).map(family=><optgroup key={family} label={family}>{CONSTELLATIONS.filter(s=>SIGNS[s].family===family).map(s=><option key={s} value={s}>{SIGNS[s].name}</option>)}</optgroup>)}</select>
 {sign?<div className="heritage-summary"><p>{sign.description}</p><dl><div><dt>Passive affinity</dt><dd>{sign.contexts.join(' · ')} +1</dd></div><div><dt>Resource bonus</dt><dd>{RESOURCE_IDS.filter(r=>sign.resources?.[r]).map(r=>`${r} +${sign.resources?.[r]}`).join(' · ')||'None'}</dd></div><div><dt>Daily power</dt><dd>{sign.power.name} — {powerDescription(value)}</dd></div></dl></div>:<p className="muted">No astral affinity or power. You may attune later at a standing marker.</p>}
 </div>
}
export function CelestialPanel({character,minute,onActivate}:{character:Character;minute:number;onActivate:()=>void}){
 const c=character.celestial,sign=c.sign==='none'?null:SIGNS[c.sign]
 const blocked=celestialPowerBlocked(character,minute),charged=c.chargeDay===dayIndex(minute)
 return <section className="faith-panel" aria-label="Celestial attunement"><div className="level-line"><strong>{sign?sign.name:'No constellation'}</strong></div>
 {sign&&<><p className="muted">Affinity: {sign.contexts.join(' · ')} +1</p><p className="muted">{powerDescription(c.sign)}</p><button disabled={!!blocked} onClick={onActivate}>Invoke {sign.power.name}</button><p className="muted" role="status">{charged?'Power charged for a matching check.':blocked??'Power ready.'}</p></>}
 </section>
}
export function Attunement({character,minute,onAttune}:{character:Character;minute:number;onAttune:(id:SignId)=>void}){
 const [target,setTarget]=useState<SignId>(character.celestial.sign)
 const blocked=attuneBlocked(character.celestial,target,minute)
 return <details className="shrine-faith"><summary>Attune at the standing marker</summary><p className="muted">One change per day. Changing preserves current resources where possible, but does not refill them or refresh your daily power.</p><ConstellationPicker id="marker-constellation" value={target} onChange={setTarget}/><button disabled={!!blocked} onClick={()=>onAttune(target)}>Attune to selected constellation</button>{blocked&&<p className="muted">{blocked}</p>}</details>
}
export function ConstellationLab(){
 const [character,setCharacter]=useState(()=>createCharacter('unbound',undefined,[],'none','lantern'))
 const [minute,setMinute]=useState(480)
 const [context,setContext]=useState<TraitContext>('darkness')
 const [last,setLast]=useState<CheckResult|null>(null)
 const [target,setTarget]=useState<SignId>('wayfarer')
 const [message,setMessage]=useState('')
 const request={skill:'Celestial test',dc:15,mode:'normal' as const,modifiers:[]}
 const resolved=signCheck(character.celestial,request,[context],minute)
 const odds=probabilities(resolved.request)
 function reset(id:SignId){setCharacter(createCharacter('unbound',undefined,[],'none',id));setMinute(480);setLast(null);setMessage('')}
 function spend(id:ResourceId){setCharacter(c=>adjustResources(c,{[id]:-25}));setMessage('')}
 function roll(){const r=signCheck(character.celestial,request,[context],minute);setLast(performCheck(r.request));setCharacter(c=>({...c,celestial:r.celestial}));setMessage('')}
 function invoke(){setCharacter(c=>activateCelestial(c,minute));setLast(null);setMessage('Power invoked.')}
 const blocked=attuneBlocked(character.celestial,target,minute)
 return <section className="dice-lab" id="constellation-lab" aria-label="Constellation laboratory"><h2>Constellation laboratory</h2><p>Compare all thirteen signs under the same check, activate powers, test depletion and restoration, and verify the daily cooldown or changing signs.</p>
 <div className="lab-grid"><article><h3>Test character</h3><ConstellationPicker id="lab-constellation" value={character.celestial.sign} onChange={reset}/><CelestialPanel character={character} minute={minute} onActivate={invoke}/><p>{clock(minute)}</p>
 {RESOURCE_IDS.map(id=><div className="resource-test" key={id}><span>{id}: {character.resources[id].current}/{character.resources[id].max}</span><button onClick={()=>spend(id)}>Spend 25 {id}</button></div>)}
 <p role="status" className="muted">{message}</p><div className="resource-actions"><button onClick={()=>{setMinute(m=>m+1440);setLast(null);setMessage('')}}>Advance one day</button><button onClick={()=>{reset('lantern');setContext('darkness');setTarget('wayfarer')}}>Reset constellation laboratory</button></div></article>
 <article><h3>Power and check</h3><label htmlFor="celestial-context">Check context</label><select id="celestial-context" value={context} onChange={e=>{setContext(e.target.value as TraitContext);setLast(null)}}>{[...CONTEXTS,...TRAIT_CONTEXTS].map(c=><option key={c}>{c}</option>)}</select><p>DC 15 success chance: <strong>{((odds.success+odds['critical-success'])*100).toFixed(1)}%</strong></p><button className="primary" onClick={roll}>Roll celestial check</button>{last&&<CheckDisplay result={last}/>}
 <h3>Attunement test</h3><label htmlFor="lab-attune">New constellation</label><select id="lab-attune" value={target} onChange={e=>setTarget(e.target.value as SignId)}><option value="none">No constellation</option>{CONSTELLATIONS.map(id=><option key={id} value={id}>{SIGNS[id].name}</option>)}</select><div className="resource-actions"><button disabled={!!blocked} onClick={()=>{setCharacter(c=>attuneCharacter(c,target,minute));setLast(null);setMessage('Attunement changed.')}}>Change test attunement</button></div>{blocked&&<p className="muted">{blocked}</p>}
 </article></div><h3>All constellations · passive comparison</h3><div className="heritage-table-wrap"><table className="heritage-table"><thead><tr><th>Sign</th><th>Health</th><th>Stamina</th><th>Magicka</th><th>Context bonus</th><th>DC 15 success</th><th>Daily power</th></tr></thead><tbody>{CONSTELLATIONS.map(id=>{const c=createCharacter('unbound',undefined,[],'none',id),r=signCheck(c.celestial,request,[context],minute),p=probabilities(r.request);return <tr key={id} className={c.celestial.sign===character.celestial.sign?'selected':''}><th scope="row">{SIGNS[id].name}</th><td>{c.resources.health.max}</td><td>{c.resources.stamina.max}</td><td>{c.resources.magicka.max}</td><td>+{SIGNS[id].contexts.includes(context)?1:0}</td><td>{((p.success+p['critical-success'])*100).toFixed(1)}%</td><td>{SIGNS[id].power.name}</td></tr>})}</tbody></table></div>
 </section>
}
