import {useState} from 'react'
import {ANCESTRIES,HERITAGES,CONTEXTS,DAMAGE_TYPES,CAPABILITY_LABEL,contextualCheck,resolveDamage,type AncestryId,type CheckContext,type DamageType,type HeritageId} from '../engine/ancestry'
import {createCharacter,applyDamage,SKILLS,RESOURCE_IDS,skillLabel,skillModifier,withSkillModifier,type SkillId} from '../engine/character'
import {performCheck,probabilities,type CheckResult} from '../engine/dice'
import {CheckDisplay} from './DiceLab'
const signed=(n:number)=>n>=0?`+${n}`:String(n)
export function HeritageSummary({heritage}:{heritage:HeritageId}){
 const h=HERITAGES[heritage]
 return <div className="heritage-summary"><p>{h.description}</p><dl>
 <div><dt>Skill affinities</dt><dd>{SKILLS.filter(s=>h.affinities[s.id]).map(s=>`${s.label} +${h.affinities[s.id]}`).join(' · ')||'None'}</dd></div>
 <div><dt>Resources</dt><dd>{RESOURCE_IDS.filter(id=>h.resources[id]).map(id=>`${id} +${h.resources[id]}`).join(' · ')||'Standard'}</dd></div>
 <div><dt>Resistances</dt><dd>{DAMAGE_TYPES.filter(t=>h.resistances[t]).map(t=>`${t} ${h.resistances[t]}%`).join(' · ')||'None'}</dd></div>
 <div><dt>Contextual affinity</dt><dd>{h.contexts.map(c=>`${c} +2`).join(' · ')||'None'}</dd></div>
 <div><dt>Capabilities</dt><dd>{h.capabilities.map(c=>CAPABILITY_LABEL[c]).join(' · ')||'Standard'}</dd></div>
 </dl></div>
}
export function AncestryPicker({value,onChange,id='heritage'}:{value:AncestryId;onChange:(value:AncestryId)=>void;id?:string}){
 return <><label htmlFor={id}>Ancestry</label><select id={id} value={value} onChange={e=>onChange(e.target.value as AncestryId)}>{ANCESTRIES.map(a=><option key={a} value={a}>{HERITAGES[a].name}</option>)}</select><HeritageSummary heritage={value}/></>
}
export function AncestryLab(){
 const [id,setId]=useState<AncestryId>('northerner')
 const [character,setCharacter]=useState(()=>createCharacter('northerner'))
 const [skill,setSkill]=useState<SkillId>('sneak')
 const [context,setContext]=useState<CheckContext>('wilderness')
 const [damageType,setDamageType]=useState<DamageType>('frost')
 const [damage,setDamage]=useState(20)
 const [last,setLast]=useState<CheckResult|null>(null)
 const [damageReport,setDamageReport]=useState('')
 function change(a:AncestryId){setId(a);setCharacter(createCharacter(a));setLast(null);setDamageReport('')}
 function request(a:AncestryId){
   return contextualCheck(a,withSkillModifier(createCharacter(a),skill,{skill:skillLabel(skill),dc:15,mode:'normal',modifiers:[]}),[context])
 }
 return <section className="dice-lab" id="ancestry-lab" aria-label="Ancestry laboratory"><h2>Ancestry laboratory</h2><p>Compare every heritage under identical checks and damage, then test an isolated character.</p>
 <div className="lab-grid"><article><h3>Profile</h3><div className="dice-controls ancestry-picker"><AncestryPicker id="lab-heritage" value={id} onChange={change}/></div><p>Health: <strong>{character.resources.health.current} / {character.resources.health.max}</strong></p>
 <button onClick={()=>{setCharacter(createCharacter(id));setLast(null);setDamageReport('')}}>Reset heritage test</button></article><article><h3>Scenario</h3><div className="dice-controls">
 <label>Test skill<select value={skill} onChange={e=>{setSkill(e.target.value as SkillId);setLast(null)}}>{SKILLS.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
 <label>Context<select value={context} onChange={e=>{setContext(e.target.value as CheckContext);setLast(null)}}>{CONTEXTS.map(c=><option key={c}>{c}</option>)}</select></label>
 <label>Damage type<select value={damageType} onChange={e=>{setDamageType(e.target.value as DamageType);setDamageReport('')}}>{DAMAGE_TYPES.map(t=><option key={t}>{t}</option>)}</select></label>
 <label>Raw damage<input type="number" min={0} max={1000} value={damage} onChange={e=>{setDamage(Math.max(0,Math.min(1000,Math.trunc(Number(e.target.value)||0))));setDamageReport('')}}/></label></div>
 <div className="resource-actions"><button className="primary" onClick={()=>setLast(performCheck(request(id)))}>Roll heritage check</button><button onClick={()=>{const result=resolveDamage(id,damageType,damage);const next=applyDamage(character,damageType,damage);setDamageReport(`${result.raw} raw → ${result.applied} after ${result.resistance}% resistance · ${character.resources.health.current-next.resources.health.current} health lost`);setCharacter(next)}}>Apply test damage</button></div>
 {last&&<CheckDisplay result={last}/>}<p className="muted" role="status">{damageReport}</p>
 </article></div>
 <h3>Compare all ancestries · DC 15</h3><div className="heritage-table-wrap"><table className="heritage-table"><thead><tr><th>Ancestry</th><th>Skill rank</th><th>Skill mod.</th><th>Context mod.</th><th>Success</th><th>Resistance</th><th>Damage</th></tr></thead><tbody>{ANCESTRIES.map(a=>{const c=createCharacter(a),r=request(a),p=probabilities(r),d=resolveDamage(a,damageType,damage);return <tr key={a} className={a===id?'selected':''}><th scope="row">{HERITAGES[a].name}</th><td>{c.skills[skill].rank}</td><td>{signed(skillModifier(c.skills[skill].rank))}</td><td>{signed(HERITAGES[a].contexts.includes(context)?2:0)}</td><td>{((p.success+p['critical-success'])*100).toFixed(1)}%</td><td>{d.resistance}%</td><td>{d.applied}</td></tr>})}</tbody></table></div></section>
}
