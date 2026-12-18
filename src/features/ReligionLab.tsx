import {useState} from 'react'
import {DEITY_IDS,DEITIES,DEEDS,DEED_LABELS,createFaith,applyDeed,convertFaith,conversionBlocked,devotionTier,blessingStrength,baseDevotion,scaledDevotion,religiousCheck,rewardUsed,type Deed,type Faith,type FaithId} from '../engine/religion'
import {CONTEXTS} from '../engine/ancestry'
import {TRAIT_CONTEXTS,type TraitContext,type TraitId} from '../engine/traits'
import {performCheck,probabilities,type CheckResult} from '../engine/dice'
import {CheckDisplay} from './DiceLab'
import {clock} from '../engine/session'
const signed=(v:number)=>v>0?`+${v}`:String(v)
export function FaithPicker({value,onChange,id='faith'}:{value:FaithId;onChange:(id:FaithId)=>void;id?:string}){
 const deity=value==='none'?null:DEITIES[value]
 return <div className="background-picker"><label htmlFor={id}>Faith</label><select id={id} value={value} onChange={e=>onChange(e.target.value as FaithId)}><option value="none">No deity</option>{(['Ninefold Covenant','Old Powers'] as const).map(circle=><optgroup key={circle} label={circle}>{DEITY_IDS.filter(d=>DEITIES[d].circle===circle).map(d=><option key={d} value={d}>{DEITIES[d].name}</option>)}</optgroup>)}</select>
 {deity?<div className="heritage-summary"><p>{deity.domain} · {deity.circle}</p><dl><div><dt>Approved</dt><dd>{deity.approves.map(d=>DEED_LABELS[d]).join(' · ')}</dd></div><div><dt>Forbidden</dt><dd>{deity.forbids.map(d=>DEED_LABELS[d]).join(' · ')}</dd></div><div><dt>Blessing</dt><dd>{deity.blessing.join(' · ')} (+1 at 50 favor, +2 at 75)</dd></div></dl></div>:<p className="muted">No religious requirements or divine blessings.</p>}
 </div>
}
export function FaithPanel({faith}:{faith:Faith}){
 const name=faith.deity==='none'?'No deity':DEITIES[faith.deity].name
 return <section className="faith-panel" aria-label="Devotion"><div className="level-line"><strong>{name}</strong>{faith.deity!=='none'&&<small>{devotionTier(faith.favor)}</small>}</div>
 {faith.deity!=='none'&&<><p className="muted">Favor {faith.favor}/100</p><progress aria-label="Divine favor" value={faith.favor} max={100}/><p className="muted">{blessingStrength(faith)?`Blessing +${blessingStrength(faith)} · ${DEITIES[faith.deity].blessing.join(', ')}`:'Blessing inactive · 50 favor required'}</p><details><summary>Dogmas and devotion history</summary><p className="trait-benefit">{DEITIES[faith.deity].approves.map(d=>DEED_LABELS[d]).join(' · ')}</p><p className="trait-drawback">{DEITIES[faith.deity].forbids.map(d=>DEED_LABELS[d]).join(' · ')}</p><ol className="background-actions">{faith.history.slice().reverse().map((r,i)=><li key={i}>{clock(r.minute)} · {DEED_LABELS[r.deed]} · {signed(r.delta)} → {r.favorAfter}</li>)}</ol></details></>}
 </section>
}
export function ShrineFaith({faith,minute,onConvert}:{faith:Faith;minute:number;onConvert:(id:FaithId)=>void}){
 const [target,setTarget]=useState<FaithId>(faith.deity)
 const blocked=conversionBlocked(faith,target,minute)
 return <details className="shrine-faith"><summary>Change or renounce faith</summary><p className="muted">Changing paths resets favor to 10 (or 0 without a deity). You can change faith only once per in-world day.</p><FaithPicker id="shrine-faith" value={target} onChange={setTarget}/><button disabled={!!blocked} onClick={()=>onConvert(target)}>Adopt selected faith</button>{blocked&&<p className="muted">{blocked}</p>}</details>
}
export function ReligionLab(){
 const [faith,setFaith]=useState(()=>createFaith('hearthkeeper'))
 const [minute,setMinute]=useState(480)
 const [deed,setDeed]=useState<Deed>('mercy')
 const [devout,setDevout]=useState(false)
 const [context,setContext]=useState<TraitContext>('mercy')
 const [conversion,setConversion]=useState<FaithId>('none')
 const [last,setLast]=useState<CheckResult|null>(null)
 const traits:readonly TraitId[]=devout?['devout']:[]
 const request=religiousCheck(faith,{skill:'Blessing test',dc:15,mode:'normal',modifiers:[]},[context])
 const odds=probabilities(request)
 const change=scaledDevotion(faith.deity,deed,traits)
 const actual=faith.deity!=='none'&&change>0&&rewardUsed(faith,deed,minute)?0:Math.max(0,Math.min(100,faith.favor+change))-faith.favor
 const blocked=conversionBlocked(faith,conversion,minute)
 function reset(id:FaithId){setFaith(createFaith(id));setMinute(480);setLast(null)}
 return <section className="dice-lab" id="religion-lab" aria-label="Religion laboratory"><h2>Religion laboratory</h2><p>Practice, transgress, advance days and test conditional blessings on an isolated follower. Compare how the same deed affects every deity.</p>
 <div className="lab-grid"><article><h3>Follower</h3><FaithPicker value={faith.deity} onChange={reset} id="lab-faith"/><FaithPanel faith={faith}/><p>{clock(minute)}</p><label className="religion-toggle"><input type="checkbox" checked={devout} onChange={e=>setDevout(e.target.checked)}/> Devout trait</label><div className="resource-actions"><button onClick={()=>{setMinute(m=>m+1440);setLast(null)}}>Advance one day</button><button onClick={()=>{reset('hearthkeeper');setDeed('mercy');setDevout(false);setContext('mercy');setConversion('none')}}>Reset religion laboratory</button></div></article>
 <article><h3>Devotion scenario</h3><div className="dice-controls"><label>Deed<select value={deed} onChange={e=>setDeed(e.target.value as Deed)}>{DEEDS.map(d=><option value={d} key={d}>{DEED_LABELS[d]}</option>)}</select></label><label>Blessing context<select value={context} onChange={e=>{setContext(e.target.value as TraitContext);setLast(null)}}>{[...CONTEXTS,...TRAIT_CONTEXTS].map(c=><option key={c}>{c}</option>)}</select></label></div><p>Favor change: <strong>{signed(actual)}</strong>{change>0&&actual===0&&rewardUsed(faith,deed,minute)?' · Already rewarded today':''}</p><div className="resource-actions"><button className="primary" onClick={()=>{setFaith(f=>applyDeed(f,deed,minute,traits));setLast(null)}}>Perform deed</button><button onClick={()=>setLast(performCheck(request))}>Roll blessing check</button></div><p className="muted">DC 15 success chance: {((odds.success+odds['critical-success'])*100).toFixed(1)}%</p>{last&&<CheckDisplay result={last}/>}
 <h3>Conversion test</h3><label htmlFor="lab-conversion">New faith</label><select id="lab-conversion" value={conversion} onChange={e=>setConversion(e.target.value as FaithId)}><option value="none">No deity</option>{DEITY_IDS.map(d=><option key={d} value={d}>{DEITIES[d].name}</option>)}</select><div className="resource-actions"><button disabled={!!blocked} onClick={()=>{setFaith(f=>convertFaith(f,conversion,minute));setLast(null)}}>Convert test follower</button></div>{blocked&&<p className="muted">{blocked}</p>}
 </article></div>
 <h3>Compare all deities · {DEED_LABELS[deed]}</h3><div className="heritage-table-wrap"><table className="heritage-table"><thead><tr><th>Deity</th><th>Domain</th><th>Base favor</th><th>With chosen traits</th></tr></thead><tbody>{DEITY_IDS.map(d=><tr key={d} className={faith.deity===d?'selected':''}><th scope="row">{DEITIES[d].name}</th><td>{DEITIES[d].domain}</td><td>{signed(baseDevotion(d,deed))}</td><td>{signed(scaledDevotion(d,deed,traits))}</td></tr>)}</tbody></table></div>
 </section>
}
