import {prologuePreset} from '../features/PrologueLab'
import {archivePreset} from '../features/ArchiveLab'
import {startEncounter,playCombat} from '../engine/session'
import {newInventory} from '../engine/inventory'
import {LEGACY_BACKGROUND} from '../engine/background'
import {createWorld} from '../engine/world'
import {describe,it,expect} from 'vitest'
import {newSession,applyAction,useCelestialPower} from '../engine/session'
import {createCharacter,gainSkillXp} from '../engine/character'
import {scenes} from '../content/demo'
import {loadSession,saveSession,SAVE_KEY,type SaveStore} from './save'
const store=():SaveStore=>{const map=new Map<string,string>();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>{map.set(k,v)},removeItem:k=>{map.delete(k)}}}
describe('local save',()=>{
 it('preserves a new evacuation encounter on reload',()=>{const storage=store(),session=startEncounter(prologuePreset('raiders'),()=>20);saveSession(storage,session);expect(loadSession(storage)).toEqual({kind:'ok',session})})
 it('reports missing saves',()=>expect(loadSession(store())).toEqual({kind:'empty'}))
 it('round trips a session',()=>{const s=store(),session=newSession('Nara');saveSession(s,session);expect(loadSession(s)).toEqual({kind:'ok',session})})
 it('rejects malformed JSON',()=>{const s=store();s.setItem(SAVE_KEY,'{');expect(loadSession(s).kind).toBe('error')})
 it('rejects unknown versions and scenes',()=>{const s=store();for(const patch of [{version:99},{scene:'unknown'}]){s.setItem(SAVE_KEY,JSON.stringify({...newSession('Nara'),...patch}));expect(loadSession(s).kind).toBe('error')}})
 it('reports storage access failure',()=>expect(loadSession({...store(),getItem:()=>{throw Error('blocked')}}).kind).toBe('error'))
})

describe('save migration and roll integrity',()=>{
 it('loads M0 saves without losing progress',()=>{const s=store();const old={version:1,name:'Nara',minute:900,scene:'ridge',journal:['Past event']};s.setItem(SAVE_KEY,JSON.stringify(old));expect(loadSession(s)).toEqual({kind:'ok',session:{...old,version:14,world:createWorld(),rolls:[],character:createCharacter(),inventory:newInventory(LEGACY_BACKGROUND)}})})
 it('round trips the check log and rejects tampered totals',()=>{const s=store(),a=scenes.crossroads.actions.find(a=>a.check)!;const session=applyAction(newSession('Nara'),a,()=>12);saveSession(s,session);expect(loadSession(s)).toEqual({kind:'ok',session});s.setItem(SAVE_KEY,JSON.stringify({...session,rolls:session.rolls.map(r=>({...r,check:{...r.check,total:99}}))}));expect(loadSession(s).kind).toBe('error')})
})

describe('character save schema',()=>{
 it('migrates M1 saves retaining previous roll history',()=>{const s=store();const current=applyAction(newSession('Nara'),scenes.crossroads.actions.find(a=>a.check)!,()=>15);const {character:_,...old}=current;s.setItem(SAVE_KEY,JSON.stringify({...old,version:2}));expect(loadSession(s)).toEqual({kind:'ok',session:{...old,version:14,world:createWorld(),character:createCharacter(),inventory:newInventory(LEGACY_BACKGROUND)}})})
 it('persists progression and rejects invalid character data',()=>{const s=store(),session=newSession('A'),advanced={...session,character:gainSkillXp(session.character,'speech',500)};saveSession(s,advanced);expect(loadSession(s)).toEqual({kind:'ok',session:advanced});s.setItem(SAVE_KEY,JSON.stringify({...advanced,character:{...advanced.character,level:99}}));expect(loadSession(s).kind).toBe('error')})
})

describe('ancestry save migration',()=>{
 it('retains M2 progression as a neutral legacy character without adding bonuses',()=>{const s=store(),session=newSession('A'),advanced=gainSkillXp(session.character,'speech',500);const {heritage:_,...oldCharacter}=advanced;s.setItem(SAVE_KEY,JSON.stringify({...session,version:3,character:oldCharacter}));expect(loadSession(s)).toEqual({kind:'ok',session:{...session,character:advanced}})})
 it('retains a selected ancestry and its base stats across reload',()=>{const s=store(),session=newSession('A','orc');saveSession(s,session);expect(loadSession(s)).toEqual({kind:'ok',session})})
})

describe('background migration',()=>{
 it('retains M3 ancestry and training without retroactive background bonuses',()=>{const s=store(),session=newSession('A','orc'),advanced={...session,character:gainSkillXp(session.character,'smithing',500)};const {background:_,coins:__,...oldCharacter}=advanced.character;s.setItem(SAVE_KEY,JSON.stringify({...advanced,version:4,character:oldCharacter}));expect(loadSession(s)).toEqual({kind:'ok',session:advanced})})
 it('persists independent origins, regions, professions and spent coins',()=>{const s=store(),session=newSession('A','orc',{origin:'prisoner',region:'sunlands',profession:'smith'});const action=scenes.shelter.actions.find(a=>a.coinCost)!;const next=applyAction(session,action);saveSession(s,next);expect(loadSession(s)).toEqual({kind:'ok',session:next});expect(next.character.coins).toBe(0)})
})

describe('trait migration',()=>{
 it('preserves v5 identity and progression and adds no traits',()=>{const s=store();const session=newSession('A','orc',{origin:'prisoner',region:'sunlands',profession:'smith'});const {traits:_,...oldCharacter}=session.character;s.setItem(SAVE_KEY,JSON.stringify({...session,version:5,character:oldCharacter}));expect(loadSession(s)).toEqual({kind:'ok',session})})
 it('retains chosen traits and rejects conflicting save data',()=>{const s=store(),session=newSession('A','orc',undefined,['porter','oldWound']);saveSession(s,session);expect(loadSession(s)).toEqual({kind:'ok',session});s.setItem(SAVE_KEY,JSON.stringify({...session,character:{...session.character,traits:['porter','acrobat']}}));expect(loadSession(s).kind).toBe('error')})
})

describe('faith migration',()=>{
 it('retains all v6 traits and progress with no retroactive faith',()=>{const s=store(),session=newSession('A','orc',undefined,['porter']);const {faith:_,...oldCharacter}=session.character;s.setItem(SAVE_KEY,JSON.stringify({...session,version:6,character:oldCharacter}));expect(loadSession(s)).toEqual({kind:'ok',session})})
 it('persists faith history and rejects future devotion events',()=>{const s=store();const session=newSession('A','orc',{origin:'prisoner',region:'sunlands',profession:'smith'},['devout'],'justicar');const prayed=applyAction(session,scenes.shelter.actions.find(a=>a.dailyPrayer)!);saveSession(s,prayed);expect(loadSession(s)).toEqual({kind:'ok',session:prayed});s.setItem(SAVE_KEY,JSON.stringify({...prayed,minute:1}));expect(loadSession(s).kind).toBe('error')})
})

describe('constellation migration',()=>{
 it('preserves v7 faith and progress with no retroactive celestial choice',()=>{const s=store(),session=newSession('A','orc',undefined,['porter'],'justicar');const {celestial:_,...oldCharacter}=session.character;s.setItem(SAVE_KEY,JSON.stringify({...session,version:7,character:oldCharacter}));expect(loadSession(s)).toEqual({kind:'ok',session})})
 it('persists daily usage and rejects a future power use',()=>{const s=store(),session=useCelestialPower(newSession('A','orc',undefined,[],'justicar','lantern'));saveSession(s,session);expect(loadSession(s)).toEqual({kind:'ok',session});s.setItem(SAVE_KEY,JSON.stringify({...session,character:{...session.character,celestial:{...session.character.celestial,lastPowerDay:9,chargeDay:9}}}));expect(loadSession(s).kind).toBe('error')})
})

describe('adventure migration',()=>{
 it('migrates v8 without losing existing progress',()=>{const s=store(),session=newSession('A','orc');const {world:_,...old}=session;s.setItem(SAVE_KEY,JSON.stringify({...old,version:8}));expect(loadSession(s)).toEqual({kind:'ok',session})})
 it('rejects an invalid quest state',()=>{const s=store(),session=newSession('A');s.setItem(SAVE_KEY,JSON.stringify({...session,world:{...session.world,quest:'completed'}}));expect(loadSession(s).kind).toBe('error')})
})
it('migrates v9 quest state and supplies neutral prologue trust',()=>{const s=store(),session=newSession('A');const {mara:_,elric:__,...trust}=session.world.trust;s.setItem(SAVE_KEY,JSON.stringify({...session,version:9,world:{...session.world,quest:'accepted',trust}}));expect(loadSession(s)).toEqual({kind:'ok',session:{...session,world:{...session.world,quest:'accepted'}}})})
it('migrates v10 starter possessions into real inventory',()=>{const s=store(),session=newSession('A','orc',{origin:'prisoner',region:'sunlands',profession:'smith'});const {inventory:_,...old}=session;s.setItem(SAVE_KEY,JSON.stringify({...old,version:10}));expect(loadSession(s)).toEqual({kind:'ok',session})})
it('rejects invalid inventory in current saves',()=>{const s=store(),session=newSession('A');s.setItem(SAVE_KEY,JSON.stringify({...session,inventory:{...session.inventory,items:{'Iron dagger':-2}}}));expect(loadSession(s).kind).toBe('error')})
it('migrates v11 with existing inventory intact',()=>{const s=store(),session=newSession('A','orc',{origin:'prisoner',region:'sunlands',profession:'smith'});s.setItem(SAVE_KEY,JSON.stringify({...session,version:11}));expect(loadSession(s)).toEqual({kind:'ok',session})})

it('round trips an encounter and rejects bad combat saves',()=>{const s=store();let n=0;let session=startEncounter({...newSession('A'),scene:'courtyard'},sides=>n++===0?sides:1);session=playCombat(session,{kind:'move',to:{x:1,y:7}});saveSession(s,session);expect(loadSession(s)).toEqual({kind:'ok',session});s.setItem(SAVE_KEY,JSON.stringify({...session,combat:{...session.combat,remaining:999}}));expect(loadSession(s).kind).toBe('error')})

it('round trips the archive seal and validates quest item ownership',()=>{const s=store(),session=archivePreset('vault');saveSession(s,session);expect(loadSession(s)).toEqual({kind:'ok',session});const items={...session.inventory.items};delete items['Calibration seal'];s.setItem(SAVE_KEY,JSON.stringify({...session,inventory:{...session.inventory,items}}));expect(loadSession(s).kind).toBe('error')})
it('persists archive combat on the correct board',()=>{const s=store();let n=0;const session=startEncounter(archivePreset('guard'),side=>n++===0?side:1);saveSession(s,session);expect(loadSession(s)).toEqual({kind:'ok',session})})
it('migrates v12 inventory and active courtyard combat without resetting the encounter',()=>{const s=store();let n=0;const session=startEncounter({...newSession('A'),scene:'courtyard'},side=>n++===0?side:1);s.setItem(SAVE_KEY,JSON.stringify({...session,version:12}));expect(loadSession(s)).toEqual({kind:'ok',session})})
