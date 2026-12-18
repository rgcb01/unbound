import type {CheckRequest,Outcome} from './dice'
import {initialRank,initialResource,isHeritageId,resolveDamage,type HeritageId,type DamageType} from './ancestry'
import {LEGACY_BACKGROUND,ORIGIN_DATA,backgroundRank,isBackground,type Background} from './background'
import {traitResource,traitExperience,isTraitSelection,traitSelectionError,type TraitId} from './traits'
import {createFaith,isFaith,type Faith,type FaithId} from './religion'
import {createCelestial,isCelestial,signResource,powerBlocked,activatePower,attuneSign,SIGNS,type Celestial,type SignId} from './constellation'
export const SKILL_GROUPS = [
  {label:'Warrior',skills:[['oneHanded','One-handed'],['twoHanded','Two-handed'],['archery','Archery'],['block','Block'],['heavyArmor','Heavy armor'],['smithing','Smithing']]},
  {label:'Mage',skills:[['alteration','Alteration'],['conjuration','Conjuration'],['destruction','Destruction'],['illusion','Illusion'],['restoration','Restoration'],['enchanting','Enchanting']]},
  {label:'Rogue',skills:[['sneak','Sneak'],['lightArmor','Light armor'],['lockpicking','Lockpicking'],['pickpocket','Pickpocket'],['speech','Speech'],['alchemy','Alchemy']]}
] as const
export type SkillId = typeof SKILL_GROUPS[number]['skills'][number][0]
export const SKILLS=SKILL_GROUPS.flatMap(group=>group.skills.map(([id,label])=>({id,label,group:group.label})))
export const RESOURCE_IDS=['health','stamina','magicka'] as const
export type ResourceId=typeof RESOURCE_IDS[number]
export interface Skill {readonly rank:number;readonly xp:number}
export interface Resource {readonly current:number;readonly max:number}
export interface Character {
 readonly heritage:HeritageId
 readonly background:Background
 readonly traits:readonly TraitId[]
 readonly faith:Faith
 readonly celestial:Celestial
 readonly coins:number
 readonly skills:Readonly<Record<SkillId,Skill>>
 readonly resources:Readonly<Record<ResourceId,Resource>>
 readonly level:number;readonly levelXp:number;readonly pendingIncreases:number
}
export type ResourceChanges=Partial<Record<ResourceId,number>>
export const xpToNext=(rank:number)=>rank>=100?0:20+rank
export const xpToLevel=(level:number)=>4+level
export function skillLabel(id:SkillId){return SKILLS.find(s=>s.id===id)!.label}
export function skillModifier(rank:number){return Math.floor((rank-15)/10)}
export function skillTier(rank:number){return rank>=100?'Master':rank>=75?'Expert':rank>=50?'Adept':rank>=25?'Apprentice':'Novice'}
export function createCharacter(heritage:HeritageId='unbound',background:Background=LEGACY_BACKGROUND,traits:readonly TraitId[]=[],deity:FaithId='none',sign:SignId='none'):Character {
 if(!isHeritageId(heritage)||!isBackground(background))throw Error('Unknown character identity.')
 const invalid=traitSelectionError(traits);if(invalid)throw Error(invalid)
 const celestial=createCelestial(sign)
 const skills=Object.fromEntries(SKILLS.map(s=>[s.id,{rank:initialRank(heritage,s.id)+backgroundRank(background,s.id),xp:0}])) as Record<SkillId,Skill>
 const resources=Object.fromEntries(RESOURCE_IDS.map(id=>[id,{current:initialResource(heritage,id)+traitResource(traits,id)+signResource(sign,id),max:initialResource(heritage,id)+traitResource(traits,id)+signResource(sign,id)}])) as Record<ResourceId,Resource>
 return {heritage,background:{...background},traits:[...traits],faith:createFaith(deity),celestial,coins:ORIGIN_DATA[background.origin].coins,skills,resources,level:1,levelXp:0,pendingIncreases:0}
}
export function gainSkillXp(character:Character,id:SkillId,amount:number):Character {
 if(!SKILLS.some(s=>s.id===id)||!Number.isSafeInteger(amount)||amount<0||amount>100000)throw Error('Invalid skill experience.')
 const prev=character.skills[id]
 if(prev.rank>=100||amount===0)return character
 const group=SKILLS.find(s=>s.id===id)!.group
 let rank=prev.rank,xp=prev.xp+traitExperience(character.traits,id,group,amount),level=character.level,levelXp=character.levelXp,pendingIncreases=character.pendingIncreases
 while(rank<100&&xp>=xpToNext(rank)){
   xp-=xpToNext(rank);rank++;levelXp++
   if(levelXp>=xpToLevel(level)){levelXp-=xpToLevel(level);level++;pendingIncreases++}
 }
 if(rank===100)xp=0
 return {...character,skills:{...character.skills,[id]:{rank,xp}},level,levelXp,pendingIncreases}
}
export function experienceForOutcome(outcome:Outcome):number {
 return {'critical-success':25,success:15,partial:10,failure:5,'critical-failure':5}[outcome]
}
export function withSkillModifier(character:Character,id:SkillId,request:CheckRequest):CheckRequest {
 const rank=character.skills[id].rank
 return {...request,modifiers:[...request.modifiers,{label:`${skillLabel(id)} (${rank})`,value:skillModifier(rank)}]}
}
export function adjustResources(character:Character,changes:ResourceChanges):Character {
 const resources={...character.resources}
 for(const id of RESOURCE_IDS){
  const change=changes[id]??0
  if(!Number.isSafeInteger(change))throw Error('Invalid resource change.')
  const r=resources[id];resources[id]={...r,current:Math.max(0,Math.min(r.max,r.current+change))}
 }
 return {...character,resources}
}
export function resourceBlock(character:Character,changes:ResourceChanges={}):ResourceId|undefined {
 return RESOURCE_IDS.find(id=>(changes[id]??0)<0&&character.resources[id].current<-(changes[id]??0))
}
export function increaseResource(character:Character,id:ResourceId):Character {
 if(!RESOURCE_IDS.includes(id)||character.pendingIncreases<=0)throw Error('No resource increase available.')
 const r=character.resources[id]
 return {...character,pendingIncreases:character.pendingIncreases-1,resources:{...character.resources,[id]:{max:r.max+10,current:r.current+10}}}
}
export function applyDamage(character:Character,type:DamageType,raw:number):Character {
 return adjustResources(character,{health:-resolveDamage(character.heritage,type,raw).applied})
}
export function changeCoins(character:Character,amount:number):Character {
 const coins=character.coins+amount
 if(!Number.isSafeInteger(amount)||!Number.isSafeInteger(coins)||coins<0)throw Error('Invalid coin change.')
 return {...character,coins}
}
export function celestialPowerBlocked(character:Character,minute:number):string|undefined{
 const blocked=powerBlocked(character.celestial,minute)
 if(blocked||character.celestial.sign==='none')return blocked
 const power=SIGNS[character.celestial.sign].power
 if(power.kind==='restore'&&!RESOURCE_IDS.some(id=>(power.restore[id]??0)>0&&character.resources[id].current<character.resources[id].max))return 'Affected resources are already full.'
 return undefined
}
export function activateCelestial(character:Character,minute:number):Character{
 const blocked=celestialPowerBlocked(character,minute);if(blocked)throw Error(blocked)
 const result=activatePower(character.celestial,minute)
 return adjustResources({...character,celestial:result.celestial},result.restore)
}
export function attuneCharacter(character:Character,sign:SignId,minute:number):Character{
 const celestial=attuneSign(character.celestial,sign,minute)
 const resources={...character.resources}
 for(const id of RESOURCE_IDS){
  const max=resources[id].max-signResource(character.celestial.sign,id)+signResource(sign,id)
  resources[id]={max,current:Math.min(resources[id].current,max)}
 }
 return {...character,celestial,resources}
}
export function isCharacter(value:unknown):value is Character {
 if(!value||typeof value!=='object')return false
 const c=value as Character
 if(!isHeritageId(c.heritage)||!isBackground(c.background)||!isTraitSelection(c.traits)||!isFaith(c.faith)||!isCelestial(c.celestial)||!Number.isSafeInteger(c.coins)||c.coins<0||!Number.isSafeInteger(c.level)||c.level<1||c.level>100||!Number.isSafeInteger(c.levelXp)||c.levelXp<0||c.levelXp>=xpToLevel(c.level)||!Number.isSafeInteger(c.pendingIncreases)||c.pendingIncreases<0||c.pendingIncreases>=c.level||!c.skills||!c.resources)return false
 if(Object.keys(c.skills).length!==SKILLS.length||Object.keys(c.resources).length!==RESOURCE_IDS.length)return false
 for(const {id} of SKILLS){
  const s=c.skills[id]
  if(!s||!Number.isSafeInteger(s.rank)||s.rank<initialRank(c.heritage,id)+backgroundRank(c.background,id)||s.rank>100||!Number.isSafeInteger(s.xp)||s.xp<0||(s.rank===100?s.xp!==0:s.xp>=xpToNext(s.rank)))return false
 }
 for(const id of RESOURCE_IDS){
  const r=c.resources[id]
  if(!r||!Number.isSafeInteger(r.max)||r.max<initialResource(c.heritage,id)+traitResource(c.traits,id)+signResource(c.celestial.sign,id)||r.max%10!==0||!Number.isSafeInteger(r.current)||r.current<0||r.current>r.max)return false
 }
 // Every earned level corresponds to its required count of skill rank increases.
 const ranks=SKILLS.reduce((n,{id})=>n+c.skills[id].rank-initialRank(c.heritage,id)-backgroundRank(c.background,id),0)
 const earned=(c.level-1)*(c.level+8)/2+c.levelXp
 const spent=RESOURCE_IDS.reduce((n,id)=>n+(c.resources[id].max-initialResource(c.heritage,id)-traitResource(c.traits,id)-signResource(c.celestial.sign,id))/10,0)
 return ranks===earned&&spent+c.pendingIncreases===c.level-1
}
