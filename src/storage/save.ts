import {SAVE_VERSION, type Session} from '../engine/session'
export const SAVE_KEY = 'unbound.session.v1'
export interface SaveStore {getItem(key:string):string|null;setItem(key:string,value:string):void;removeItem(key:string):void}
export type LoadResult = {kind:'empty'}|{kind:'ok';session:Session}|{kind:'error';message:string}
function isSession(x:unknown): x is Session {
  if (typeof x!=='object'||x===null) return false
  const s=x as Partial<Session>
  return s.version===SAVE_VERSION && typeof s.name==='string' && !!s.name.trim() && s.name.length<=48 &&
    typeof s.minute==='number' && Number.isSafeInteger(s.minute) && s.minute>=0 &&
    (s.scene==='crossroads'||s.scene==='shelter'||s.scene==='ridge') &&
    Array.isArray(s.journal) && s.journal.every(v=>typeof v==='string')
}
export function loadSession(store:SaveStore):LoadResult {
  try {
    const raw=store.getItem(SAVE_KEY)
    if(raw===null)return {kind:'empty'}
    const data:unknown=JSON.parse(raw)
    return isSession(data)?{kind:'ok',session:data}:{kind:'error',message:'This save is invalid or uses an unsupported version.'}
  }catch{return {kind:'error',message:'Unable to read the local save.'}}
}
export function saveSession(store:SaveStore,session:Session):void {
  if(!isSession(session))throw new Error('Invalid session.')
  store.setItem(SAVE_KEY,JSON.stringify(session))
}
