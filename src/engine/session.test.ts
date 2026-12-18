import {describe,it,expect} from 'vitest'
import {newSession,applyAction,clock} from './session'
import {scenes} from '../content/demo'
describe('session',()=>{
  it('creates an isolated session',()=>{const a=newSession(' A '), b=newSession('B');expect(a.name).toBe('A');expect(a.journal).not.toBe(b.journal)})
  it('rejects an empty name',()=>expect(()=>newSession(' ')).toThrow())
  it('applies actions without mutating previous state',()=>{const a=newSession('A');const b=applyAction(a,scenes.crossroads.actions[0]);expect(b.scene).toBe('shelter');expect(b.minute).toBe(495);expect(b.journal).toHaveLength(2);expect(a.scene).toBe('crossroads')})
  it('formats day boundaries',()=>expect(clock(1440)).toBe('Day 2 · 00:00'))
  it('rejects negative time',()=>expect(()=>applyAction(newSession('A'),{...scenes.crossroads.actions[0],minutes:-1})).toThrow())
})
describe('checked narrative actions',()=>{
 const action=scenes.crossroads.actions.find(a=>a.check)!
 it('records a visible roll, time and distinct success/failure consequences',()=>{
  const original=newSession('A')
  const a=applyAction(original,action,()=>20), b=applyAction(original,action,()=>1)
  expect(a.rolls[0]).toMatchObject({actor:'A',actionId:'crossroads.tracks',minute:490,check:{outcome:'critical-success',faces:[20]}})
  expect(b.rolls[0].check.outcome).toBe('critical-failure')
  expect(a.journal.at(-1)).not.toBe(b.journal.at(-1))
  expect(original.rolls).toHaveLength(0)
 })
 it('prevents rerolling a resolved story opportunity',()=>{const s=applyAction(newSession('A'),action,()=>1);expect(()=>applyAction(s,action,()=>20)).toThrow()})
})
describe('character integration',()=>{
 it('spends stamina on travel, restores it at camp and blocks unaffordable movement',()=>{
  const c=newSession('A'),climb=scenes.crossroads.actions[1]
  const ridge=applyAction(c,climb)
  expect(ridge.character.resources.stamina.current).toBe(80)
  const tired={...c,character:{...c.character,resources:{...c.character.resources,stamina:{current:10,max:100}}}}
  expect(()=>applyAction(tired,climb)).toThrow('Not enough stamina')
  const shelter=applyAction(tired,scenes.crossroads.actions[0])
  expect(applyAction(shelter,scenes.shelter.actions[0]).character.resources.stamina.current).toBe(40)
 })
 it('trains the skill used, captures its pre-roll modifier and applies failure injuries',()=>{
  const action=scenes.crossroads.actions.find(a=>a.check)!
  const c=applyAction(newSession('A'),action,()=>1)
  expect(c.character.skills.sneak.xp).toBe(5)
  expect(c.character.resources.health.current).toBe(95)
  expect(c.rolls[0].check.request.modifiers).toContainEqual({label:'Sneak (15)',value:0})
 })
})
