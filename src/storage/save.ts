import {SAVE_VERSION, SCENE_IDS, type Session} from '../engine/session'
import {isCombat} from '../tactical/combat'
import {newInventory,isInventory} from '../engine/inventory'
import {createWorld,isWorld} from '../engine/world'
import {createCelestial} from '../engine/constellation'
import {createFaith} from '../engine/religion'
import {LEGACY_BACKGROUND} from '../engine/background'
import {createCharacter,isCharacter} from '../engine/character'
import {isCheckResult} from '../engine/dice'
// Keep the original storage key to migrate M0 saves in place.
export const SAVE_KEY = 'unbound.session.v1'
export interface SaveStore {getItem(key:string):string|null;setItem(key:string,value:string):void;removeItem(key:string):void}
export type LoadResult = {kind:'empty'}|{kind:'ok';session:Session}|{kind:'error';message:string}
function migrateIdentity(x:unknown):Session|null {
  if(typeof x!=='object'||x===null)return null
  const s=x as Partial<Session>&{version?:number}
  if(typeof s.name!=='string'||!s.name.trim()||s.name.length>48||typeof s.minute!=='number'||!Number.isSafeInteger(s.minute)||s.minute<0||
    !SCENE_IDS.some(id=>id===s.scene)||!Array.isArray(s.journal)||!s.journal.every(v=>typeof v==='string'))return null
  const rawVersion=(x as {version?:unknown}).version
  if(rawVersion===1)return {...s,version:SAVE_VERSION,world:createWorld(),rolls:[],character:createCharacter()} as Session
  if((rawVersion!==2&&rawVersion!==3&&rawVersion!==4&&rawVersion!==5&&rawVersion!==6&&rawVersion!==7&&rawVersion!==8&&rawVersion!==9&&rawVersion!==10&&rawVersion!==11&&rawVersion!==12&&rawVersion!==13&&rawVersion!==SAVE_VERSION)||!Array.isArray(s.rolls))return null
  const ids=new Set<string>()
  let lastMinute=0
  for(const r of s.rolls){
    if(!r||typeof r.actionId!=='string'||!r.actionId.trim()||ids.has(r.actionId)||typeof r.actor!=='string'||!r.actor.trim()||!Number.isSafeInteger(r.minute)||r.minute<lastMinute||r.minute>s.minute||!isCheckResult(r.check))return null
    ids.add(r.actionId);lastMinute=r.minute
  }
  if(rawVersion===2)return {...s,version:SAVE_VERSION,world:createWorld(),character:createCharacter()} as Session
  if(rawVersion===3||rawVersion===4){
    const character={...s.character,...(rawVersion===3?{heritage:'unbound'}:{}),background:LEGACY_BACKGROUND,coins:0,traits:[],faith:createFaith(),celestial:createCelestial()}
    return isCharacter(character)?{...s,version:SAVE_VERSION,world:createWorld(),character} as Session:null
  }
  if(rawVersion===5){const character={...s.character,traits:[],faith:createFaith(),celestial:createCelestial()};return isCharacter(character)?{...s,version:SAVE_VERSION,world:createWorld(),character} as Session:null}
  if(rawVersion===6){const character={...s.character,faith:createFaith(),celestial:createCelestial()};return isCharacter(character)?{...s,version:SAVE_VERSION,world:createWorld(),character} as Session:null}
  if(rawVersion===7){const character={...s.character,celestial:createCelestial()};return isCharacter(character)?{...s,version:SAVE_VERSION,world:createWorld(),character} as Session:null}
  if(!isCharacter(s.character))return null
  const faith=s.character.faith,day=Math.floor(s.minute/1440)
  if((faith.lastConversionDay!==null&&faith.lastConversionDay>day)||Object.values(faith.rewardedDays).some(d=>d>day)||faith.history.some(r=>r.minute>s.minute!))return null
  const celestial=s.character.celestial
  if([celestial.lastPowerDay,celestial.lastAttuneDay,celestial.chargeDay].some(d=>d!==null&&d>day))return null
  if(rawVersion===8)return {...s,version:SAVE_VERSION,world:createWorld()} as Session
  if(rawVersion===9){const world=s.world?{...s.world,trust:{...s.world.trust,mara:0,elric:0}}:null;return isWorld(world)?{...s,version:SAVE_VERSION,world} as Session:null}
  return isWorld(s.world)?{...s,version:SAVE_VERSION} as Session:null
}
function migrate(x:unknown):Session|null {
 const session=migrateIdentity(x)
 if(!session)return null
 const version=(x as {version:number}).version
 if(version<11)return {...session,inventory:newInventory(session.character.background)}
 if(!isInventory(session.inventory,session.character.traits))return null
 if(version===11){const {combat:_,...rest}=session;return rest}
 if(session.combat!==undefined&&(!(((session.scene==='courtyard'||session.scene==='raiderParley')&&session.combat.boardId==='yard')||(session.scene==='archiveHall'&&session.combat.boardId==='ruin')||(session.scene==='archiveVault'&&session.combat.boardId==='sanctum'))||!isCombat(session.combat,session.character,session.inventory)))return null
 if((session.inventory.items['Calibration seal']??0)!==(session.world.flags.includes('archiveRecovered')&&!session.world.flags.includes('archiveDelivered')?1:0))return null
 return session
}
export function loadSession(store:SaveStore):LoadResult {
  try {
    const raw=store.getItem(SAVE_KEY)
    if(raw===null)return {kind:'empty'}
    const data:unknown=JSON.parse(raw)
    const session=migrate(data)
    return session?{kind:'ok',session}:{kind:'error',message:'This save is invalid or uses an unsupported version.'}
  }catch{return {kind:'error',message:'Unable to read the local save.'}}
}
export function saveSession(store:SaveStore,session:Session):void {
  if(session.version!==SAVE_VERSION||!migrate(session))throw new Error('Invalid session.')
  store.setItem(SAVE_KEY,JSON.stringify(session))
}
