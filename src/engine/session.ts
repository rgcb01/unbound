import {performCheck,type CheckRequest,type CheckResult,type Outcome,type RandomSource} from './dice'
export const SAVE_VERSION = 2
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
}
interface Consequence {destination:SceneId;entry:string}
export interface Action extends Consequence {
  label:string; minutes:number;
  check?:{id:string;request:CheckRequest;outcomes:Record<Outcome,Consequence>}
}
export function newSession(name: string): Session {
  const trimmed = name.trim()
  if (!trimmed || trimmed.length > 48) throw new Error('Enter a name between 1 and 48 characters.')
  return {version:SAVE_VERSION,name:trimmed,minute:480,scene:'crossroads',journal:['Your journey begins at a lonely crossroads.'],rolls:[]}
}
export function isAvailable(session:Session,action:Action):boolean {
  return !action.check||!session.rolls.some(r=>r.actionId===action.check?.id)
}
export function applyAction(session: Session, action: Action,source?:RandomSource): Session {
  if (!Number.isSafeInteger(action.minutes) || action.minutes < 0 || !Number.isSafeInteger(session.minute + action.minutes)) throw new Error('Invalid time cost.')
  if(!isAvailable(session,action))throw new Error('This opportunity has already been resolved.')
  const minute=session.minute+action.minutes
  if(action.check){
    const check=performCheck(action.check.request,source)
    const consequence=action.check.outcomes[check.outcome]
    return {...session,scene:consequence.destination,minute,journal:[...session.journal,consequence.entry],rolls:[...session.rolls,{actor:session.name,actionId:action.check.id,minute,check}]}
  }
  return {...session,scene:action.destination,minute,journal:[...session.journal,action.entry]}
}
export function clock(minute: number): string {
  const day = Math.floor(minute/1440)+1
  return `Day ${day} · ${String(Math.floor(minute%1440/60)).padStart(2,'0')}:${String(minute%60).padStart(2,'0')}`
}
