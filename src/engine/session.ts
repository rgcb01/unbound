import {performCheck,type CheckRequest,type CheckResult,type Outcome,type RandomSource} from './dice'
import {createCharacter,applyDamage,adjustResources,resourceBlock,withSkillModifier,experienceForOutcome,gainSkillXp,type Character,type SkillId,type ResourceChanges} from './character'
import {contextualCheck,hasCapability,type HeritageId,type CheckContext,type Capability,type DamageType} from './ancestry'
export const SAVE_VERSION = 4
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
  label:string; minutes:number; resources?:ResourceChanges;requires?:Capability;
  check?:{id:string;request:CheckRequest;skillId?:SkillId;contexts?:readonly CheckContext[];outcomes:Record<Outcome,Consequence>}
}
export function newSession(name: string,heritage:HeritageId='unbound'): Session {
  const trimmed = name.trim()
  if (!trimmed || trimmed.length > 48) throw new Error('Enter a name between 1 and 48 characters.')
  return {version:SAVE_VERSION,name:trimmed,minute:480,scene:'crossroads',journal:['Your journey begins at a lonely crossroads.'],rolls:[],character:createCharacter(heritage)}
}
export function isAvailable(session:Session,action:Action):boolean {
  return (!action.requires||hasCapability(session.character.heritage,action.requires))&&(!action.check||!session.rolls.some(r=>r.actionId===action.check?.id))
}
export function blockedReason(session:Session,action:Action):string|undefined {
  if(!isAvailable(session,action))return 'Already resolved.'
  const resource=resourceBlock(session.character,action.resources)
  return resource?`Not enough ${resource}.`:undefined
}
export function applyAction(session: Session, action: Action,source?:RandomSource): Session {
  if (!Number.isSafeInteger(action.minutes) || action.minutes < 0 || !Number.isSafeInteger(session.minute + action.minutes)) throw new Error('Invalid time cost.')
  const blocked=blockedReason(session,action)
  if(blocked)throw new Error(blocked)
  let character=adjustResources(session.character,action.resources??{})
  const minute=session.minute+action.minutes
  if(action.check){
    const skill=action.check.skillId
    const request=skill?withSkillModifier(character,skill,action.check.request):action.check.request
    const check=performCheck(contextualCheck(character.heritage,request,action.check.contexts),source)
    const consequence=action.check.outcomes[check.outcome]
    if(skill)character=gainSkillXp(character,skill,experienceForOutcome(check.outcome))
    character=adjustResources(character,consequence.effects??{})
    if(consequence.damage)character=applyDamage(character,consequence.damage.type,consequence.damage.amount)
    return {...session,character,scene:consequence.destination,minute,journal:[...session.journal,consequence.entry],rolls:[...session.rolls,{actor:session.name,actionId:action.check.id,minute,check}]}
  }
  character=adjustResources(character,action.effects??{})
  if(action.damage)character=applyDamage(character,action.damage.type,action.damage.amount)
  return {...session,character,scene:action.destination,minute,journal:[...session.journal,action.entry]}
}
export function clock(minute: number): string {
  const day = Math.floor(minute/1440)+1
  return `Day ${day} · ${String(Math.floor(minute%1440/60)).padStart(2,'0')}:${String(minute%60).padStart(2,'0')}`
}
