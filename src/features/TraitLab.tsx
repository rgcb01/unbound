import {useState} from 'react'
import {TRAIT_IDS,TRAITS,TRAIT_STATS,TRAIT_CONTEXTS,MAX_TRAITS,traitSelectionError,traitPercent,traitCheck,traitExperience,carryingCapacity,lootChance,adjustedTravelTime,adjustedCosts,adjustedRecovery,adjustedPrice,type TraitId,type TraitStat,type TraitContext} from '../engine/traits'
import {createCharacter,RESOURCE_IDS,SKILLS,type SkillId} from '../engine/character'
import {CONTEXTS} from '../engine/ancestry'
import {performCheck,probabilities,type CheckResult} from '../engine/dice'
import {CheckDisplay} from './DiceLab'

const STAT_LABEL:Record<TraitStat,string>={carryCapacity:'Carrying capacity',randomLoot:'Random loot chance',foodNeed:'Food need',martialXp:'Martial XP',magicXp:'Magic XP',purchasePrice:'Purchase price',staminaCost:'Stamina cost',movement:'Tactical movement',potionPotency:'Potion potency',potionDuration:'Potion duration',favorGain:'Favor gain',favorLoss:'Favor loss',physicalDamage:'Physical attack damage',restRecovery:'Rest recovery',travelTime:'Travel time'}
const PLANNED:readonly TraitStat[]=['carryCapacity','randomLoot','foodNeed','movement','potionPotency','potionDuration','favorGain','favorLoss','physicalDamage']
export function TraitPicker({value,onChange}:{value:readonly TraitId[];onChange:(v:readonly TraitId[])=>void}){
 return <fieldset className="trait-picker"><legend>Traits · {value.length}/{MAX_TRAITS} selected</legend><p className="muted">Optional trade-offs. Choose none or up to three; incompatible pairs are disabled. Loot, carrying capacity, survival, tactical movement, potions, physical attacks and devotion are preview rules until their systems arrive.</p><div className="trait-grid">{TRAIT_IDS.map(id=>{
   const t=TRAITS[id],selected=value.includes(id),reason=selected?undefined:traitSelectionError([...value,id])
   return <label key={id} className={'trait-option '+(selected?'selected':'')+(reason?' locked':'')}><input type="checkbox" checked={selected} disabled={!!reason} onChange={()=>onChange(selected?value.filter(v=>v!==id):[...value,id])}/><span><strong>{t.name}</strong><small className="trait-benefit">{t.benefit}</small><small className="trait-drawback">{t.drawback}</small>{reason&&value.length<MAX_TRAITS&&<small>{reason}</small>}</span></label>
 })}</div></fieldset>
}
export function TraitLab(){
 const [traits,setTraits]=useState<readonly TraitId[]>(['porter'])
 const [capacity,setCapacity]=useState(100),[chance,setChance]=useState(60)
 const [skill,setSkill]=useState<SkillId>('alteration')
 const [context,setContext]=useState<TraitContext>('solo')
 const [roll,setRoll]=useState<[CheckResult,CheckResult]|null>(null)
 const character=createCharacter('unbound',undefined,traits),neutral=createCharacter()
 const request={skill:'Test check',dc:15,mode:'normal' as const,modifiers:[]}
 const modified=traitCheck(traits,request,[context])
 const odds=probabilities(modified),baseOdds=probabilities(request)
 const group=SKILLS.find(s=>s.id===skill)!.group
 const rows=[
  ['Carry capacity (planned)',capacity,carryingCapacity(traits,capacity)],
  ['Random loot chance (planned)',chance+'%',(lootChance(traits,chance/100,'random')*100).toFixed(1)+'%'],
  ['Authored rewards (unchanged)',chance+'%',(lootChance(traits,chance/100,'authored')*100).toFixed(1)+'%'],
  ['Equipped loot (unchanged)',chance+'%',(lootChance(traits,chance/100,'equipped')*100).toFixed(1)+'%'],
  ...RESOURCE_IDS.map(id=>[`Maximum ${id}`,neutral.resources[id].max,character.resources[id].max]),
  ['25 base skill XP',25,traitExperience(traits,skill,group,25)],
  ['20 Stamina cost',20,-(adjustedCosts(traits,{stamina:-20}).stamina??0)],
  ['30 Stamina rest recovery',30,adjustedRecovery(traits,{stamina:30},['rest']).stamina??0],
  ['25-minute travel',25,adjustedTravelTime(traits,25,['travel'])],
  ['100-coin purchase',100,adjustedPrice(traits,100)],
  ['DC 15 success',(100*(baseOdds.success+baseOdds['critical-success'])).toFixed(1)+'%',(100*(odds.success+odds['critical-success'])).toFixed(1)+'%']
 ]
 return <section className="dice-lab" id="trait-lab" aria-label="Trait laboratory"><h2>Trait laboratory</h2><p>Compare identical neutral characters with and without traits. Planned outputs are calculated by the rules engine but not connected to their future systems yet.</p>
 <TraitPicker value={traits} onChange={v=>{setTraits(v);setRoll(null)}}/>
 <div className="dice-controls background-shared"><label>Base carrying capacity<input type="number" min={0} max={1000} value={capacity} onChange={e=>setCapacity(Math.max(0,Math.min(1000,Number(e.target.value)||0)))}/></label><label>Base loot chance (%)<input type="number" min={0} max={100} value={chance} onChange={e=>setChance(Math.max(0,Math.min(100,Number(e.target.value)||0)))}/></label><label>XP skill<select value={skill} onChange={e=>setSkill(e.target.value as SkillId)}>{SKILLS.map(s=><option value={s.id} key={s.id}>{s.label}</option>)}</select></label><label>Check context<select value={context} onChange={e=>{setContext(e.target.value as TraitContext);setRoll(null)}}>{[...TRAIT_CONTEXTS,...CONTEXTS].map(c=><option key={c}>{c}</option>)}</select></label></div>
 <div className="heritage-table-wrap"><table className="heritage-table"><thead><tr><th>Scenario</th><th>Without traits</th><th>With traits</th></tr></thead><tbody>{rows.map(([name,base,value])=><tr key={name}><th scope="row">{name}</th><td>{base}</td><td>{value}</td></tr>)}</tbody></table></div>
 <h3>Combined modifiers</h3><dl className="combined-traits">{TRAIT_STATS.filter(s=>traitPercent(traits,s)!==100).map(s=><div key={s}><dt>{STAT_LABEL[s]}{PLANNED.includes(s)?' (planned)':''}</dt><dd>{traitPercent(traits,s)}%</dd></div>)}</dl>
 <div className="resource-actions"><button className="primary" onClick={()=>setRoll([performCheck(request),performCheck(modified)])}>Roll both trait profiles</button><button onClick={()=>{setTraits(['porter']);setCapacity(100);setChance(60);setSkill('alteration');setContext('solo');setRoll(null)}}>Reset trait laboratory</button></div>
 {roll&&<div className="lab-grid"><article><h3>Without traits</h3><CheckDisplay result={roll[0]}/></article><article><h3>With traits</h3><CheckDisplay result={roll[1]}/></article></div>}
 </section>
}
