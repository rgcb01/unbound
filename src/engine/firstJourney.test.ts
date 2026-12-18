import {describe,it,expect} from 'vitest'
import {slicePreset,journeyProgress} from '../features/FirstJourney'
import {scenes} from '../content/demo'
import {applyAction,storyCheckPreview,startEncounter,playCombat,finishEncounter,canStartEncounter,type Session} from './session'
import {combatBlocked} from '../tactical/combat'
import {saveSession,loadSession} from '../storage/save'
const step=(s:Session,label:string,face=20)=>applyAction(s,scenes[s.scene].actions.find(a=>a.label===label)!,()=>face)
describe('First journey vertical slice',()=>{
 it('narrative check previews match the check that actually rolls and never mutate the session',()=>{
  const s=step(slicePreset('start'),'Attend the hearing')
  const action=scenes[s.scene].actions.find(a=>a.label==='Explain your origin and ask for release')!,before=JSON.stringify(s)
  const p=storyCheckPreview(s,action)!
  let hits=0
  for(let face=1;face<=20;face++){
   const result=applyAction(s,action,()=>face).rolls.at(-1)!.check
   expect(result.request).toEqual(p.request)
   if(['success','critical-success'].includes(result.outcome))hits++
  }
  expect(p.success).toBeCloseTo(hits/20);expect(JSON.stringify(s)).toBe(before)
  expect(storyCheckPreview(applyAction(s,action,()=>20),action)).toBeNull()
 })
 it('connects detention, village, final encounter and paid contract with real actions',()=>{
  expect(journeyProgress(slicePreset('start')).step).toBe(0)
  const village=slicePreset('village')
  expect(journeyProgress(village).step).toBe(2)
  expect(village.world.flags).toContain('rescuedWorker')
  expect(village.inventory.items['Iron dagger']).toBe(1)
  const warden=slicePreset('warden')
  expect(journeyProgress(warden).step).toBe(3)
  expect(canStartEncounter(warden)).toBe(true)
  expect(()=>step(warden,'Recover the calibration seal')).toThrow()
  const done=slicePreset('complete')
  expect(journeyProgress(done).complete).toBe(true)
  expect(done.world.flags).toEqual(expect.arrayContaining(['reportedFlood','wardenDormant','archiveClaimed']))
  expect(done.inventory.items['Engineer’s brooch']).toBe(1)
  expect(done.character.coins).toBe(42)
 })
 it('failed checks and a wrong puzzle answer still allow a complete journey',()=>{
  const s=slicePreset('failure')
  expect(journeyProgress(s).complete).toBe(true)
  expect(s.world.flags).toEqual(expect.arrayContaining(['archiveTrapTriggered','archiveWrongFirst','wardenDormant']))
  expect(s.rolls.length).toBeGreaterThan(3)
 })
 it('allows retreat from the final tactical encounter and a noncombat recovery',()=>{
  let n=0,s=startEncounter(slicePreset('warden'),sides=>n++===0?sides:1)
  expect(s.combat?.boardId).toBe('sanctum')
  expect(s.combat?.fighters.length).toBe(3)
  s=playCombat(s,{kind:'retreat'})
  s=finishEncounter(s)
  expect(s.world.flags).toContain('wardenRetreated')
  s=step(s,'Inspect the sentinel’s control plaque')
  s=step(s,'Drain the sentinel’s pressure core')
  s=step(s,'Recover the calibration seal')
  expect(s.inventory.items['Calibration seal']).toBe(1)
 })
 it('wins the final battle with actual turns, claims its loot and recovers the seal',()=>{
  let n=0,s=startEncounter(slicePreset('warden'),sides=>n++===0?sides:1)
  let saved:string|null=null
  const store={getItem:()=>saved,setItem:(_:string,v:string)=>{saved=v},removeItem:()=>{saved=null}}
  saveSession(store,s);expect(loadSession(store)).toEqual({kind:'ok',session:s})
  for(let turn=0;turn<25&&s.combat?.status==='active';turn++){
   const b={combat:s.combat,character:s.character,inventory:s.inventory}
   const targets=b.combat.fighters.filter(u=>u.faction==='enemy'&&u.hp>0)
   const actions=targets.flatMap(t=>[{kind:'attack' as const,target:t.id},{kind:'bolt' as const,target:t.id}])
   const action=actions.find(a=>!combatBlocked(b,a))
   if(action)s=playCombat(s,action,x=>x)
   if(s.combat?.status==='active')s=playCombat(s,{kind:'end'},()=>1)
  }
  expect(s.combat?.status).toBe('won')
  s=playCombat(s,{kind:'loot',item:'Bronze pressure core'})
  s=finishEncounter(s)
  expect(s.world.flags).toContain('wardenDefeated')
  expect(s.inventory.items['Bronze pressure core']).toBe(1)
  expect(step(s,'Recover the calibration seal').inventory.items['Calibration seal']).toBe(1)
 })

})
