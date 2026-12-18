import {performCheck,type CheckRequest,type CheckResult,type Outcome,type RandomSource} from './dice'
import {createCharacter,activateCelestial,attuneCharacter,changeCoins,applyDamage,adjustResources,resourceBlock,withSkillModifier,experienceForOutcome,gainSkillXp,type Character,type SkillId,type ResourceChanges} from './character'
import {contextualCheck,hasCapability,type HeritageId,type CheckContext,type Capability,type DamageType} from './ancestry'
import {LEGACY_BACKGROUND,ORIGIN_DATA,backgroundCheck,type Background,type ProfessionId,type OriginId} from './background'
import {traitCheck,timeContext,adjustedTravelTime,adjustedCosts,adjustedRecovery,adjustedPrice,type TraitId,type TraitContext,type Activity} from './traits'
import {applyDeed,rewardUsed,religiousCheck,convertFaith,DEITIES,DEED_LABELS,type Deed,type FaithId} from './religion'
import {signCheck,SIGNS,type SignId} from './constellation'
export const SAVE_VERSION = 8
export type SceneId = 'crossroads' | 'shelter' | 'ridge'
export interface RollRecord {
  readonly actionId:string;readonly actor:string;readonly minute:number;readonly check:CheckResult
}
export interface Session {
  version: typeof SAVE_VERSION
  name: string
  minute: number
  scene: SceneId
  journal: string[]
  rolls: readonly RollRecord[]
  character: Character
}
interface Consequence {destination:SceneId;entry:string;effects?:ResourceChanges;deed?:Deed;damage?:{type:DamageType;amount:number}}
export interface Action extends Consequence {
  label:string; minutes:number; resources?:ResourceChanges;requires?:Capability;requiresProfession?:ProfessionId;requiresOrigin?:OriginId;coinCost?:number;activities?:readonly Activity[];requiresFaith?:boolean;dailyPrayer?:boolean;
  check?:{id:string;request:CheckRequest;skillId?:SkillId;contexts?:readonly CheckContext[];traitContexts?:readonly TraitContext[];outcomes:Record<Outcome,Consequence>}
}
export function newSession(name: string,heritage:HeritageId='unbound',background:Background=LEGACY_BACKGROUND,traits:readonly TraitId[]=[],deity:FaithId='none',sign:SignId='none'): Session {
  const trimmed = name.trim()
  if (!trimmed || trimmed.length > 48) throw new Error('Enter a name between 1 and 48 characters.')
  const character=createCharacter(heritage,background,traits,deity,sign)
  const origin=ORIGIN_DATA[background.origin]
  return {version:SAVE_VERSION,name:trimmed,minute:480,scene:origin.scene,journal:[origin.intro],rolls:[],character}
}
export function isAvailable(session:Session,action:Action):boolean {
  return (!action.requiresFaith||session.character.faith.deity!=='none')&&(!action.requiresProfession||session.character.background.profession===action.requiresProfession)&&(!action.requiresOrigin||session.character.background.origin===action.requiresOrigin)&&(!action.requires||hasCapability(session.character.heritage,action.requires))&&(!action.check||!session.rolls.some(r=>r.actionId===action.check?.id))
}
export function actionCosts(session:Session,action:Action){
  const traits=session.character.traits
  return {minutes:adjustedTravelTime(traits,action.minutes,action.activities),resources:adjustedCosts(traits,action.resources),coins:adjustedPrice(traits,action.coinCost??0)}
}
export function blockedReason(session:Session,action:Action):string|undefined {
  if(!isAvailable(session,action))return 'This opportunity is unavailable.'
  if(action.dailyPrayer&&rewardUsed(session.character.faith,'prayer',session.minute+actionCosts(session,action).minutes))return 'Already prayed today.'
  const costs=actionCosts(session,action)
  if(costs.coins>session.character.coins)return 'Not enough coin.'
  const resource=resourceBlock(session.character,costs.resources)
  return resource?`Not enough ${resource}.`:undefined
}
function resolveDeed(character:Character,deed:Deed|undefined,minute:number,entry:string){
  if(!deed)return {character,entry}
  const faith=applyDeed(character.faith,deed,minute,character.traits)
  const change=faith.favor-character.faith.favor
  return {character:{...character,faith},entry:change===0?entry:`${entry} (${DEED_LABELS[deed]}: favor ${change>0?'+':''}${change}.)`}
}
export function changeFaith(session:Session,deity:FaithId):Session{
 if(session.scene!=='shelter')throw Error('A wayside shrine is required.')
 const faith=convertFaith(session.character.faith,deity,session.minute)
 return {...session,character:{...session.character,faith},journal:[...session.journal,deity==='none'?'You renounce your former devotion.':`You embrace the path of ${DEITIES[deity].name}.`]}
}
export function useCelestialPower(session:Session):Session{
 const character=activateCelestial(session.character,session.minute)
 const sign=character.celestial.sign
 if(sign==='none')throw Error('No constellation.')
 return {...session,character,journal:[...session.journal,`You invoke ${SIGNS[sign].power.name}.`]}
}
export function changeConstellation(session:Session,sign:SignId):Session{
 if(session.scene!=='ridge')throw Error('A standing marker is required.')
 const character=attuneCharacter(session.character,sign,session.minute)
 return {...session,character,journal:[...session.journal,sign==='none'?'You release your stellar attunement.':`You attune to ${SIGNS[sign].name}.`]}
}
export function applyAction(session: Session, action: Action,source?:RandomSource): Session {
  if (!Number.isSafeInteger(action.minutes) || action.minutes < 0 || !Number.isSafeInteger(session.minute + action.minutes)) throw new Error('Invalid time cost.')
  const costs=actionCosts(session,action)
  const blocked=blockedReason(session,action)
  if(blocked)throw new Error(blocked)
  const cost=costs.coins
  if(!Number.isSafeInteger(action.coinCost??0)||(action.coinCost??0)<0||!Number.isSafeInteger(cost)||cost<0)throw Error('Invalid coin cost.')
  let character=adjustResources(changeCoins(session.character,-cost),costs.resources)
  const minute=session.minute+costs.minutes
  if(action.check){
    const skill=action.check.skillId
    const request=skill?withSkillModifier(character,skill,action.check.request):action.check.request
    const identityRequest=backgroundCheck(character.background,contextualCheck(character.heritage,request,action.check.contexts),action.check.contexts)
    const contexts=[...action.check.contexts??[],...action.check.traitContexts??[],timeContext(session.minute),'solo'] as const
    const stellar=signCheck(character.celestial,religiousCheck(character.faith,traitCheck(character.traits,identityRequest,contexts),contexts),contexts,session.minute)
    const check=performCheck(stellar.request,source)
    character={...character,celestial:stellar.celestial}
    const consequence=action.check.outcomes[check.outcome]
    if(skill)character=gainSkillXp(character,skill,experienceForOutcome(check.outcome))
    character=adjustResources(character,adjustedRecovery(character.traits,consequence.effects,action.activities))
    if(consequence.damage)character=applyDamage(character,consequence.damage.type,consequence.damage.amount)
    const resolved=resolveDeed(character,consequence.deed??action.deed,minute,consequence.entry)
    return {...session,character:resolved.character,scene:consequence.destination,minute,journal:[...session.journal,resolved.entry],rolls:[...session.rolls,{actor:session.name,actionId:action.check.id,minute,check}]}
  }
  character=adjustResources(character,adjustedRecovery(character.traits,action.effects,action.activities))
  if(action.damage)character=applyDamage(character,action.damage.type,action.damage.amount)
  const resolved=resolveDeed(character,action.deed,minute,action.entry)
  return {...session,character:resolved.character,scene:action.destination,minute,journal:[...session.journal,resolved.entry]}
}
export function clock(minute: number): string {
  const day = Math.floor(minute/1440)+1
  return `Day ${day} · ${String(Math.floor(minute%1440/60)).padStart(2,'0')}:${String(minute%60).padStart(2,'0')}`
}
