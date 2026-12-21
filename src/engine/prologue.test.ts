import {describe,expect,it} from 'vitest'
import {prologuePreset} from '../features/PrologueLab'
import {scenes} from '../content/demo'
import {applyAction,isAvailable,newSession,canStartEncounter,startEncounter,type Session} from './session'
const step=(s:Session,label:string,face=20)=>applyAction(s,scenes[s.scene].actions.find(a=>a.label===label)!,()=>face)
describe('branching prologue',()=>{
 it('personalizes detention and offers independent roads and faction trails',()=>{
  const s=newSession('Tester','woodElf',{origin:'caravan',region:'deepwood',profession:'hunter'},[],'none','none','prologue')
  expect(s.journal[0]).toContain('Valenwood')
  const actions=scenes.holding.actions.filter(a=>isAvailable(s,a))
  expect(actions.some(a=>a.label==='Explain your caravan background')).toBe(true)
  expect(actions.some(a=>a.label==='Explain your pilgrimage')).toBe(false)
  const explained=step(s,'Explain your caravan background')
  expect(explained.world.flags).toContain('originExplained')
  expect(scenes.holding.actions.filter(a=>isAvailable(explained,a)).some(a=>a.label==='Explain your caravan background')).toBe(false)
  const courtyard=step(step(explained,'Attend the hearing'),'Offer your help with emergency preparations')
  for(const [label,flag] of [['Look for Hadvar’s Imperial patrol','choseImperial'],['Look for Ralof’s Stormcloak scouts','choseStormcloak'],['Take the long maintenance road','choseIndependent']] as const){
   const escaped=step(courtyard,label)
   expect(escaped.world.flags).toContain(flag)
   expect(step(escaped,'Head west toward Falkreath').scene).toBe('falkreathRoad')
   expect(step(escaped,'Head toward Whiterun').scene).toBe('whiterunRoad')
  }
 })
 it('each escape route offers different aid and arrival testimony once without forcing a faction',()=>{
  for(const [preset,check,claim,item,report] of [
   ['imperial','Request medical supplies from the Imperial patrol','Collect the patrol’s bandages','Bandages','Report what the Imperial patrol saw'],
   ['stormcloak','Help the rebel scouts identify a safe trail','Collect the scouts’ rations','Travel rations','Warn the villagers about the roads without naming the scouts'],
   ['independent','Search for edible supplies in the woods','Pack the gathered food','Travel rations','Give your own account of the escape']
  ] as const){
   const initial=prologuePreset(preset),checked=step(initial,check)
   expect(checked.world.flags).toContain('roadAidEarned')
   const before=checked.inventory.items[item]??0,claimed=step(checked,claim)
   expect(claimed.inventory.items[item]).toBe(before+1)
   expect(()=>step(claimed,claim)).toThrow()
   const village=step(claimed,'Follow the river to Riverwood'),reported=step(village,report)
   expect(reported.world.flags).toContain('arrivalAccount')
   expect(reported.world.trust.ilen).toBe(village.world.trust.ilen+1)
   expect(()=>step(reported,report)).toThrow()
   const failed=step(initial,check,1);expect(failed.world.flags).not.toContain('roadAidEarned')
   expect(step(failed,'Follow the river to Riverwood').scene).toBe('village')
  }
 })
 it('resolves the evacuation standoff by alternate routes and preserves combat after failure',()=>{
  const start=prologuePreset('raiders')
  expect(canStartEncounter(start)).toBe(true)
  for(const [label,flag] of [['Persuade them to let the evacuees pass','skirmishParley'],['Intimidate them into leaving the passage','skirmishIntimidated'],['Find a concealed route for the evacuees','skirmishBypass'],['Pay four coins for safe passage','skirmishBarter']] as const){
   const done=step(start,label);expect(done.world.flags).toContain(flag);expect(canStartEncounter(done)).toBe(false)
   expect(canStartEncounter(step(done,'Return to the courtyard'))).toBe(false)
  }
  const failed=step(start,'Persuade them to let the evacuees pass',1)
  expect(canStartEncounter(failed)).toBe(true)
  expect(startEncounter(failed,()=>20).combat?.boardId).toBe('yard')
  const heard=step(start,'Ask what the raiders actually want')
  const before=heard.inventory.items['Travel rations'],done=step(heard,'Offer your travel rations instead of coin')
  expect(done.inventory.items['Travel rations']??0).toBe(before-1)
  expect(canStartEncounter(done)).toBe(false)
  const paid=step(start,'Pay four coins for safe passage');expect(paid.character.coins).toBe(start.character.coins-4)
  const village=step(step(step(done,'Return to the courtyard'),'Take the long maintenance road'),'Follow the river to Riverwood')
  const reported=step(village,'Tell the villagers how you helped the evacuation')
  expect(reported.world.flags).toContain('raidersReported')
 })
 it('starts in detention and can leave with legally cleared papers',()=>{let s=prologuePreset('holding');expect(s.scene).toBe('holding');s=step(s,'Ask the guard why you were detained');s=step(s,'Attend the hearing');s=step(s,'Explain your origin and ask for release');expect(s.world.flags).toContain('clearedPapers');expect(s.rolls.at(-1)?.check.request.modifiers).toContainEqual({label:'NPC trust',value:1});s=step(s,'Join the organized Imperial evacuation');expect(s.scene).toBe('woodland');expect(step(s,'Follow the river to Riverwood').scene).toBe('village')})
 it('a failed hearing and bridge never end the journey',()=>{const s=prologuePreset('bridge');expect(s.scene).toBe('courtyard');expect(s.world.flags).not.toContain('clearedPapers');expect(s.character.resources.health.current).toBeLessThan(s.character.resources.health.max);expect(step(s,'Take the long maintenance road').scene).toBe('woodland')})
 it('can obtain the key and escape through the channel',()=>{const s=step(prologuePreset('channel'),'Unlock the service gate with the maintenance key');expect(s.world.flags).toContain('escapedWater')})
 it('can free hands and avoid the hearing',()=>{let s=prologuePreset('holding');s=step(s,'Try to free yourself from the restraint');s=step(s,'Investigate the shaking walls');expect(s.scene).toBe('courtyard');expect(s.world.flags).toContain('freedHands')})
 it('can rescue the worker after a failed healing roll',()=>{let s=prologuePreset('cleared');s=step(s,'Search the infirmary for survivors');s=step(s,'Treat the worker and help them out',1);s=step(s,'Fetch the evacuation crew');expect(s.world.flags).toContain('rescuedWorker');expect(s.world.trust.mara).toBe(1)})
 it('can signal survivors and escape by the tower',()=>{let s=prologuePreset('cleared');s=step(s,'Climb to the signal tower');s=step(s,'Light the emergency beacon');expect(isAvailable(s,scenes.watchtower.actions[0])).toBe(false);s=step(s,'Descend the ridge path');expect(s.world.flags).toContain('escapedTower');expect(s.world.flags).toContain('litBeacon')})
})
