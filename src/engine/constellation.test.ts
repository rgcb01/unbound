import {describe,it,expect} from 'vitest'
import {CONSTELLATIONS,SIGNS,createCelestial,isCelestial,signCheck,activatePower,attuneSign} from './constellation'
import {createCharacter,isCharacter,activateCelestial,attuneCharacter,adjustResources,gainSkillXp,increaseResource} from './character'
import {performCheck} from './dice'
import {newSession,applyAction,useCelestialPower,changeConstellation} from './session'
import {scenes} from '../content/demo'
const request={skill:'Test',dc:15,mode:'normal' as const,modifiers:[]}
describe('constellation rules',()=>{
 it('defines thirteen valid distinct constellations and a neutral path',()=>{
  expect(CONSTELLATIONS).toHaveLength(13);expect(new Set(CONSTELLATIONS.map(id=>SIGNS[id].name)).size).toBe(13)
  for(const sign of CONSTELLATIONS){const c=createCharacter('unbound',undefined,[],'none',sign);expect(c.level).toBe(1);expect(c.levelXp).toBe(0);expect(isCharacter(c)).toBe(true)}
  expect(()=>activatePower(createCelestial(),480)).toThrow()
 })
 it('applies passive context affinity only when relevant and only once',()=>{
  const c=createCelestial('shadow')
  expect(performCheck(signCheck(c,request,['shadow','darkness'],480).request,()=>14).total).toBe(15)
  expect(performCheck(signCheck(c,request,['arcane'],480).request,()=>14).total).toBe(14)
 })
 it('adds resources to the initial baseline without generating a level reward',()=>{
  const c=createCharacter('highElf',undefined,['arcaneGift'],'none','arcanist')
  expect(c.resources.magicka).toEqual({max:180,current:180});expect(c.resources.health.max).toBe(80)
  const d=increaseResource(gainSkillXp(c,'alteration',500),'magicka')
  expect(d.resources.magicka.max).toBe(190);expect(isCharacter(d)).toBe(true)
 })
 it('restores depleted resources, refuses to waste a full resource and locks until next day',()=>{
  const c=createCharacter('unbound',undefined,[],'none','wayfarer')
  expect(()=>activateCelestial(c,480)).toThrow('full')
  const depleted=adjustResources(c,{stamina:-30}),used=activateCelestial(depleted,480)
  expect(used.resources.stamina.current).toBe(105);expect(used.celestial.lastPowerDay).toBe(0)
  expect(()=>activateCelestial(used,600)).toThrow('today')
  expect(activateCelestial(used,1920).resources.stamina.current).toBe(110)
 })
 it('charges only a matching check, consumes regardless of result, and logs named modifiers',()=>{
  const powered=activatePower(createCelestial('shadow'),480).celestial
  const mismatch=signCheck(powered,request,['arcane'],490);expect(mismatch.celestial.chargeDay).toBe(0)
  const matching=signCheck(mismatch.celestial,request,['darkness'],500)
  expect(matching.celestial.chargeDay).toBeNull();expect(matching.request.modifiers).toContainEqual({label:'Veil of Night',value:3})
  expect(performCheck(matching.request,()=>1).outcome).toBe('critical-failure')
  expect(signCheck(matching.celestial,request,['darkness'],510).request.modifiers).toHaveLength(1)
 })
 it('expires a charged power on a new day and makes the next daily use available',()=>{
  const c=activatePower(createCelestial('lantern'),480).celestial
  const expired=signCheck(c,request,['mercy'],1920)
  expect(expired.celestial.chargeDay).toBeNull();expect(expired.request.modifiers).toHaveLength(0)
  expect(activatePower(expired.celestial,1920).celestial.chargeDay).toBe(1)
 })
 it('blocks multiple attunements per day, clears charge and retains daily power cooldown',()=>{
  const c=activatePower(createCelestial('lantern'),480).celestial,swapped=attuneSign(c,'wayfarer',490)
  expect(swapped.chargeDay).toBeNull();expect(swapped.lastPowerDay).toBe(0)
  expect(()=>attuneSign(swapped,'anchor',500)).toThrow('per day')
  expect(()=>activatePower(swapped,500)).toThrow('today')
  expect(isCelestial(swapped)).toBe(true)
 })
 it('preserves earned levels and does not heal when a maximum increases',()=>{
  const c=adjustResources(increaseResource(gainSkillXp(createCharacter('unbound',undefined,[],'none','vanguard'),'archery',500),'health'),{health:-30})
  const swapped=attuneCharacter(c,'arcanist',480)
  expect(swapped.resources.health).toEqual({max:110,current:90});expect(swapped.resources.magicka).toEqual({max:120,current:100})
  expect(swapped.level).toBe(c.level);expect(isCharacter(swapped)).toBe(true)
 })
})
describe('constellation narrative integration',()=>{
 it('uses a charged blessing on the next applicable actual narrative check',()=>{
  const s=newSession('A','unbound',undefined,[],'none','lantern'),charged=useCelestialPower(s)
  const action=scenes.crossroads.actions.find(a=>a.check)!
  const result=applyAction(charged,action,()=>11)
  expect(result.rolls[0].check.request.modifiers).toContainEqual({label:'Guiding Spark',value:2})
  expect(result.character.celestial.chargeDay).toBeNull()
  expect(()=>useCelestialPower(result)).toThrow('today')
 })
 it('permits attunement only at the ridge and does not reset daily usage',()=>{
  const s=newSession('A','unbound',undefined,[],'none','lantern')
  expect(()=>changeConstellation(s,'arcanist')).toThrow('marker')
  const charged=useCelestialPower(s)
  const ridge=applyAction(charged,scenes.crossroads.actions[1])
  const attuned=changeConstellation(ridge,'wayfarer')
  expect(attuned.character.resources.stamina).toEqual({max:110,current:80})
  expect(attuned.character.celestial.chargeDay).toBeNull();expect(()=>useCelestialPower(attuned)).toThrow()
 })
})
