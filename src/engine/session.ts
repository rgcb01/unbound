import {performCheck,type CheckRequest,type CheckResult,type Outcome,type RandomSource} from './dice'
import {createCharacter,changeCoins,applyDamage,adjustResources,resourceBlock,withSkillModifier,experienceForOutcome,gainSkillXp,type Character,type SkillId,type ResourceChanges} from './character'
import {contextualCheck,hasCapability,type HeritageId,type CheckContext,type Capability,type DamageType} from './ancestry'
import {LEGACY_BACKGROUND,ORIGIN_DATA,backgroundCheck,type Background,type ProfessionId,type OriginId} from './background'
import {traitCheck,timeContext,adjustedTravelTime,adjustedCosts,adjustedRecovery,adjustedPrice,type TraitId,type TraitContext,type Activity} from './traits'
export const SAVE_VERSION = 6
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
interface Consequence {destination:SceneId;entry:string;effects?:ResourceChanges;damage?:{type:DamageType;amount:number}}
export interface Action extends Consequence {
  label:string; minutes:number; resources?:ResourceChanges;requires?:Capability;requiresProfession?:ProfessionId;requiresOrigin?:OriginId;coinCost?:number;activities?:readonly Activity[];
  check?:{id:string;request:CheckRequest;skillId?:SkillId;contexts?:readonly CheckContext[];traitContexts?:readonly TraitContext[];outcomes:Record<Outcome,Consequence>}
}
export function newSession(name: string,heritage:HeritageId='unbound',background:Background=LEGACY_BACKGROUND,traits:readonly TraitId[]=[]): Session {
  const trimmed = name.trim()
  if (!trimmed || trimmed.length > 48) throw new Error('Enter a name between 1 and 48 characters.')
  const character=createCharacter(heritage,background,traits)
  const origin=ORIGIN_DATA[background.origin]
  return {version:SAVE_VERSION,name:trimmed,minute:480,scene:origin.scene,journal:[origin.intro],rolls:[],character}
}
export function isAvailable(session:Session,action:Action):boolean {
  return (!action.requiresProfession||session.character.background.profession===action.requiresProfession)&&(!action.requiresOrigin||session.character.background.origin===action.requiresOrigin)&&(!action.requires||hasCapability(session.character.heritage,action.requires))&&(!action.check||!session.rolls.some(r=>r.actionId===action.check?.id))
}
export function actionCosts(session:Session,action:Action){
  const traits=session.character.traits
  return {minutes:adjustedTravelTime(traits,action.minutes,action.activities),resources:adjustedCosts(traits,action.resources),coins:adjustedPrice(traits,action.coinCost??0)}
}
export function blockedReason(session:Session,action:Action):string|undefined {
  if(!isAvailable(session,action))return 'This opportunity is unavailable.'
  const costs=actionCosts(session,action)
  if(costs.coins>session.character.coins)return 'Not enough coin.'
  const resource=resourceBlock(session.character,costs.resources)
  return resource?`Not enough ${resource}.`:undefined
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
    const check=performCheck(traitCheck(character.traits,identityRequest,[...action.check.contexts??[],...action.check.traitContexts??[],timeContext(session.minute),'solo']),source)
    const consequence=action.check.outcomes[check.outcome]
    if(skill)character=gainSkillXp(character,skill,experienceForOutcome(check.outcome))
    character=adjustResources(character,adjustedRecovery(character.traits,consequence.effects,action.activities))
    if(consequence.damage)character=applyDamage(character,consequence.damage.type,consequence.damage.amount)
    return {...session,character,scene:consequence.destination,minute,journal:[...session.journal,consequence.entry],rolls:[...session.rolls,{actor:session.name,actionId:action.check.id,minute,check}]}
  }
  character=adjustResources(character,adjustedRecovery(character.traits,action.effects,action.activities))
  if(action.damage)character=applyDamage(character,action.damage.type,action.damage.amount)
  return {...session,character,scene:action.destination,minute,journal:[...session.journal,action.entry]}
}
export function clock(minute: number): string {
  const day = Math.floor(minute/1440)+1
  return `Day ${day} · ${String(Math.floor(minute%1440/60)).padStart(2,'0')}:${String(minute%60).padStart(2,'0')}`
}
