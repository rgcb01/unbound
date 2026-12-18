import {FaithPanel} from './ReligionLab'
import {TRAITS} from '../engine/traits'
import {ORIGIN_DATA,REGION_DATA,PROFESSION_DATA,startingKit} from '../engine/background'
import {HERITAGES} from '../engine/ancestry'
import {useState} from 'react'
import {SKILLS,SKILL_GROUPS,RESOURCE_IDS,createCharacter,gainSkillXp,skillModifier,skillTier,xpToNext,xpToLevel,adjustResources,increaseResource,withSkillModifier,experienceForOutcome,type Character,type SkillId,type ResourceId} from '../engine/character'
import {performCheck,probabilities,type CheckResult} from '../engine/dice'
import {CheckDisplay} from './DiceLab'
const resourceNames:Record<ResourceId,string>={health:'Health',stamina:'Stamina',magicka:'Magicka'}
const signed=(n:number)=>n>=0?`+${n}`:String(n)
export function CharacterPanel({character,onIncrease,expanded=false}:{character:Character;onIncrease:(id:ResourceId)=>void;expanded?:boolean}){
 return <section className="character-panel" aria-label="Character sheet"><p className="heritage-name">{HERITAGES[character.heritage].name}</p><p className="muted">{ORIGIN_DATA[character.background.origin].name} · {REGION_DATA[character.background.region].name} · {PROFESSION_DATA[character.background.profession].name}</p>{character.traits.length>0&&<details><summary>Traits ({character.traits.length})</summary><ul className="background-actions">{character.traits.map(id=><li key={id}><strong>{TRAITS[id].name}</strong><br/><span className="trait-benefit">{TRAITS[id].benefit}</span><br/><span className="trait-drawback">{TRAITS[id].drawback}</span></li>)}</ul></details>}<p className="purse">{character.coins} coins</p><details><summary>Starting possessions</summary><ul className="background-actions">{startingKit(character.background).map(item=><li key={item.name}>{item.name} ×{item.quantity}</li>)}</ul></details><div className="level-line"><strong>Level {character.level}</strong><small>{character.levelXp}/{xpToLevel(character.level)} rank advances</small></div>
 <progress aria-label="Level progress" value={character.levelXp} max={xpToLevel(character.level)}/>
 <div className="resources">{RESOURCE_IDS.map(id=>{const r=character.resources[id];return <div key={id} className={'resource '+id}><div><span>{resourceNames[id]}</span><span>{r.current} / {r.max}</span></div><progress aria-label={resourceNames[id]} value={r.current} max={r.max}/></div>})}</div>
 {character.pendingIncreases>0&&<div className="level-allocation"><strong>{character.pendingIncreases} resource increase{character.pendingIncreases>1?'s':''} available</strong><div className="resource-actions">{RESOURCE_IDS.map(id=><button key={id} onClick={()=>onIncrease(id)}>+10 {resourceNames[id]}</button>)}</div></div>}
 <FaithPanel faith={character.faith}/><details open={expanded?true:undefined}><summary>Skills (18)</summary><div className="skill-groups">{SKILL_GROUPS.map(group=><div key={group.label}><h4>{group.label}</h4>{group.skills.map(([id,label])=>{const s=character.skills[id];return <div className="skill-row" key={id}><div><span>{label}</span><small>{s.rank} · {signed(skillModifier(s.rank))}</small></div><progress aria-label={label+' experience'} value={s.rank===100?1:s.xp} max={xpToNext(s.rank)||1}/></div>})}</div>)}</div></details>
 </section>
}
export function CharacterLab(){
 const [character,setCharacter]=useState(createCharacter)
 const [skill,setSkill]=useState<SkillId>('sneak')
 const [dc,setDc]=useState(15)
 const [last,setLast]=useState<CheckResult|null>(null)
 const [message,setMessage]=useState('')
 const stats=character.skills[skill]
 const request=withSkillModifier(character,skill,{skill:SKILLS.find(s=>s.id===skill)!.label,dc,mode:'normal',modifiers:[],allowPartial:true})
 const odds=probabilities(request)
 function train(amount:number){const next=gainSkillXp(character,skill,amount);setCharacter(next);setMessage(next===character?'Skill at maximum rank.':`Granted ${amount} practice XP · rank ${next.skills[skill].rank}.`)}
 function testSkill(){const result=performCheck(request);const xp=experienceForOutcome(result.outcome);setLast(result);setCharacter(gainSkillXp(character,skill,xp));setMessage(`${xp} XP earned from this check.`)}
 return <section className="dice-lab" id="character-lab" aria-label="Character laboratory"><h2>Character laboratory</h2><p>Exercise skill advancement, resource limits, level increases and skill-based checks on a separate test character.</p>
 <div className="lab-grid"><article><CharacterPanel character={character} expanded onIncrease={id=>setCharacter(c=>increaseResource(c,id))}/></article>
 <article><h3>Practice & checks</h3><div className="dice-controls"><label>Skill<select value={skill} onChange={e=>{setSkill(e.target.value as SkillId);setLast(null);setMessage('')}}>{SKILLS.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</select></label><label>Target DC<input type="number" min={1} max={100} value={dc} onChange={e=>setDc(Math.max(1,Math.min(100,Math.trunc(Number(e.target.value)||1))))}/></label></div>
 <p>{skillTier(stats.rank)} · Rank {stats.rank} · Modifier {signed(skillModifier(stats.rank))}</p><p className="muted">{stats.rank===100?'Maximum rank':`${stats.xp} / ${xpToNext(stats.rank)} XP`} · Success {((odds.success+odds['critical-success'])*100).toFixed(1)}%</p>
 <div className="resource-actions"><button className="primary" onClick={testSkill}>Test selected skill</button><button onClick={()=>train(100)}>Grant 100 practice XP</button><button onClick={()=>train(500)}>Grant 500 practice XP</button></div>
 <p className="muted" role="status">{message}</p>{last&&<CheckDisplay result={last}/>}
 <h3>Resource stress test</h3>{RESOURCE_IDS.map(id=><div className="resource-test" key={id}><span>{resourceNames[id]}</span><button onClick={()=>setCharacter(c=>adjustResources(c,{[id]:-25}))}>−25 {resourceNames[id]}</button><button onClick={()=>setCharacter(c=>adjustResources(c,{[id]:25}))}>+25 {resourceNames[id]}</button></div>)}
 <button onClick={()=>{setCharacter(createCharacter());setLast(null);setMessage('')}}>Reset character laboratory</button>
 </article></div></section>
}
