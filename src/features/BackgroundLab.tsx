import {useState} from 'react'
import {ORIGINS,REGIONS,PROFESSIONS,ORIGIN_DATA,REGION_DATA,PROFESSION_DATA,DEFAULT_BACKGROUND,startingKit,backgroundCheck,type Background,type OriginId,type RegionId,type ProfessionId} from '../engine/background'
import {ANCESTRIES,HERITAGES,CONTEXTS,contextualCheck,type AncestryId,type CheckContext} from '../engine/ancestry'
import {createCharacter,SKILLS,skillModifier,withSkillModifier,type SkillId} from '../engine/character'
import {newSession,clock,isAvailable} from '../engine/session'
import {scenes} from '../content/demo'
import {performCheck,probabilities,type CheckResult} from '../engine/dice'
import {CheckDisplay} from './DiceLab'
const signed=(v:number)=>v>=0?`+${v}`:String(v)
export function BackgroundSummary({background,start='origin'}:{background:Background;start?:'origin'|'prologue'}){
 const o=ORIGIN_DATA[background.origin],r=REGION_DATA[background.region],p=PROFESSION_DATA[background.profession]
 return <div className="heritage-summary"><p>{o.description}</p><p>{r.description}</p><p>{p.description}</p><dl>
 <div><dt>Origin</dt><dd>{o.name}{o.skill?` · ${SKILLS.find(s=>s.id===o.skill)!.label} +5`:''}</dd></div>
 <div><dt>Regional familiarity</dt><dd>{r.context?`${r.context} +1`:'None'}</dd></div>
 <div><dt>Training</dt><dd>{p.primary?`${SKILLS.find(s=>s.id===p.primary)!.label} +10 · ${SKILLS.find(s=>s.id===p.secondary)!.label} +5`:'None'}{p.context?` · ${p.context} +1`:''}</dd></div>
 <div><dt>Start</dt><dd>{start==='prologue'?'Helgen — holding room':scenes[o.scene].title} · {o.coins} coins</dd></div>
 <div><dt>Starting kit</dt><dd>{startingKit(background).map(i=>`${i.name} ×${i.quantity}`).join(' · ')||'None'}</dd></div>
 </dl></div>
}
export function BackgroundPicker({value,onChange,prefix,start}:{value:Background;onChange:(b:Background)=>void;prefix:string;start?:'origin'|'prologue'}){
 return <div className="background-picker">
 <label htmlFor={prefix+'-origin'}>Origin</label><select id={prefix+'-origin'} value={value.origin} onChange={e=>onChange({...value,origin:e.target.value as OriginId})}>{ORIGINS.map(id=><option key={id} value={id}>{ORIGIN_DATA[id].name}</option>)}</select>
 <label htmlFor={prefix+'-region'}>Region of origin</label><select id={prefix+'-region'} value={value.region} onChange={e=>onChange({...value,region:e.target.value as RegionId})}>{REGIONS.map(id=><option key={id} value={id}>{REGION_DATA[id].name}</option>)}</select>
 <label htmlFor={prefix+'-profession'}>Former profession</label><select id={prefix+'-profession'} value={value.profession} onChange={e=>onChange({...value,profession:e.target.value as ProfessionId})}>{PROFESSIONS.map(id=><option key={id} value={id}>{PROFESSION_DATA[id].name}</option>)}</select>
 <BackgroundSummary background={value} start={start}/>
 </div>
}
export function BackgroundLab(){
 const [a,setA]=useState<Background>({...DEFAULT_BACKGROUND,origin:'caravan',profession:'merchant'})
 const [b,setB]=useState<Background>({...DEFAULT_BACKGROUND,origin:'prisoner',profession:'smith'})
 const [heritage,setHeritage]=useState<AncestryId>('heartlander')
 const [skill,setSkill]=useState<SkillId>('speech')
 const [context,setContext]=useState<CheckContext>('negotiation')
 const [rolls,setRolls]=useState<[CheckResult,CheckResult]|null>(null)
 function request(background:Background){return backgroundCheck(background,contextualCheck(heritage,withSkillModifier(createCharacter(heritage,background),skill,{skill:SKILLS.find(s=>s.id===skill)!.label,dc:15,mode:'normal',modifiers:[]}),[context]),[context])}
 function renderProfile(background:Background){
  const s=newSession('Test traveler',heritage,background)
  const r=request(background),p=probabilities(r)
  return <><p>{scenes[s.scene].title} · {clock(s.minute)} · {s.character.coins} coins</p><p className="muted">{s.journal[0]}</p><p>Rank {s.character.skills[skill].rank} · Modifier {signed(r.modifiers.reduce((sum,m)=>sum+m.value,0))} · Success {((p.success+p['critical-success'])*100).toFixed(1)}%</p><h4>Available starting actions</h4><ul className="background-actions">{scenes[s.scene].actions.filter(action=>isAvailable(s,action)).map(action=><li key={action.label}>{action.label}</li>)}</ul></>
 }
 return <section className="dice-lab" id="background-lab" aria-label="Background laboratory"><h2>Background laboratory</h2><p>Build two independent test identities, compare their starting resources and opportunities, then roll the same difficulty check.</p>
 <div className="dice-controls background-shared"><label>Shared ancestry<select value={heritage} onChange={e=>{setHeritage(e.target.value as AncestryId);setRolls(null)}}>{ANCESTRIES.map(id=><option key={id} value={id}>{HERITAGES[id].name}</option>)}</select></label><label>Comparison skill<select value={skill} onChange={e=>{setSkill(e.target.value as SkillId);setRolls(null)}}>{SKILLS.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</select></label><label>Comparison context<select value={context} onChange={e=>{setContext(e.target.value as CheckContext);setRolls(null)}}>{CONTEXTS.map(c=><option key={c}>{c}</option>)}</select></label></div>
 <div className="lab-grid"><article><h3>Profile A</h3><BackgroundPicker prefix="profile-a" value={a} onChange={v=>{setA(v);setRolls(null)}}/>{renderProfile(a)}{rolls&&<CheckDisplay result={rolls[0]}/>}</article><article><h3>Profile B</h3><BackgroundPicker prefix="profile-b" value={b} onChange={v=>{setB(v);setRolls(null)}}/>{renderProfile(b)}{rolls&&<CheckDisplay result={rolls[1]}/>}</article></div>
 <div className="resource-actions"><button className="primary" onClick={()=>setRolls([performCheck(request(a)),performCheck(request(b))])}>Roll both profiles</button><button onClick={()=>{setA({...DEFAULT_BACKGROUND,origin:'caravan',profession:'merchant'});setB({...DEFAULT_BACKGROUND,origin:'prisoner',profession:'smith'});setHeritage('heartlander');setSkill('speech');setContext('negotiation');setRolls(null)}}>Reset background laboratory</button></div>
 </section>
}
