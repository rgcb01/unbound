export const SAVE_VERSION = 1
export type SceneId = 'crossroads' | 'shelter' | 'ridge'
export interface Session {
  version: typeof SAVE_VERSION
  name: string
  minute: number
  scene: SceneId
  journal: string[]
}
export interface Action { label: string; destination: SceneId; minutes: number; entry: string }
export function newSession(name: string): Session {
  const trimmed = name.trim()
  if (!trimmed || trimmed.length > 48) throw new Error('Enter a name between 1 and 48 characters.')
  return {version:SAVE_VERSION,name:trimmed,minute:480,scene:'crossroads',journal:['Your journey begins at a lonely crossroads.']}
}
export function applyAction(session: Session, action: Action): Session {
  if (!Number.isSafeInteger(action.minutes) || action.minutes < 0 || !Number.isSafeInteger(session.minute + action.minutes)) throw new Error('Invalid time cost.')
  return {...session,scene:action.destination,minute:session.minute+action.minutes,journal:[...session.journal,action.entry]}
}
export function clock(minute: number): string {
  const day = Math.floor(minute/1440)+1
  return `Day ${day} · ${String(Math.floor(minute%1440/60)).padStart(2,'0')}:${String(minute%60).padStart(2,'0')}`
}
