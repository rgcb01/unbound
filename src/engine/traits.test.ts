import {describe,it,expect} from 'vitest'
import {TRAIT_IDS,TRAITS,traitSelectionError,isTraitSelection,traitPercent,traitExperience,carryingCapacity,lootChance,traitCheck,adjustedCosts,adjustedRecovery,adjustedPrice,adjustedTravelTime,type TraitId} from './traits'
import {createCharacter,gainSkillXp,isCharacter,increaseResource} from './character'
import {performCheck} from './dice'
import {newSession,actionCosts,applyAction} from './session'
import {scenes} from '../content/demo'
describe('trait selection and modifiers',()=>{
 it('supports optional balanced traits and validates every compatible set of up to three',()=>{
  expect(TRAIT_IDS).toHaveLength(15)
  const sets:TraitId[][]=[[]]
  for(let a=0;a<TRAIT_IDS.length;a++){sets.push([TRAIT_IDS[a]]);for(let b=a+1;b<TRAIT_IDS.length;b++){sets.push([TRAIT_IDS[a],TRAIT_IDS[b]]);for(let c=b+1;c<TRAIT_IDS.length;c++)sets.push([TRAIT_IDS[a],TRAIT_IDS[b],TRAIT_IDS[c]])}}
  let valid=0
  for(const ids of sets)if(!traitSelectionError(ids)){expect(isCharacter(createCharacter('unbound',undefined,ids))).toBe(true);valid++}
  expect(valid).toBeGreaterThan(400)
  expect(Object.values(TRAITS).every(t=>t.benefit&&t.drawback)).toBe(true)
 })
 it('rejects incompatible, duplicate, unknown and excessive traits',()=>{
  expect(traitSelectionError(['porter','acrobat'])).toMatch(/conflicts/)
  expect(traitSelectionError(['porter','porter'])).toMatch(/repeated/)
  expect(traitSelectionError(['porter','loneWolf','scholar','robust'])).toMatch(/three|3/)
  expect(isTraitSelection(['bad'])).toBe(false)
  expect(()=>createCharacter('unbound',undefined,['arcaneGift','robust'])).toThrow()
 })
 it('keeps Porter random loot independent of authored and equipped loot',()=>{
  expect(carryingCapacity(['porter'],100)).toBe(150)
  expect(lootChance(['porter'],.6,'random')).toBeCloseTo(.45)
  expect(lootChance(['porter'],.6,'authored')).toBe(.6)
  expect(lootChance(['porter'],.6,'equipped')).toBe(.6)
 })
 it('adjusts base resources without creating level progress',()=>{
  const c=createCharacter('highElf',undefined,['arcaneGift'])
  expect(c.resources.health).toEqual({current:80,max:80})
  expect(c.resources.magicka).toEqual({current:160,max:160})
  expect(c.level).toBe(1);expect(isCharacter(c)).toBe(true)
  const advanced=increaseResource(gainSkillXp(c,'alteration',500),'health');expect(advanced.resources.health.max).toBe(90);expect(isCharacter(advanced)).toBe(true)
  expect(isCharacter({...c,traits:[]})).toBe(false)
 })
 it('applies named day/night and solo/group modifiers correctly',()=>{
  const base={skill:'Test',dc:15,mode:'normal' as const,modifiers:[]}
  expect(performCheck(traitCheck(['nocturnal','loneWolf'],base,['daylight','solo']),()=>12).total).toBe(12)
  expect(performCheck(traitCheck(['nocturnal','loneWolf'],base,['night','solo']),()=>12).total).toBe(16)
  expect(performCheck(traitCheck(['loneWolf'],base,['group']),()=>12).total).toBe(10)
 })
 it('combines XP bonuses and applies them to actual progression',()=>{
  expect(traitExperience(['scholar'],'alteration','Mage',15)).toBe(19)
  expect(traitExperience(['scholar','merchant'],'archery','Warrior',15)).toBe(9)
  expect(gainSkillXp(createCharacter('unbound',undefined,['alchemist']),'alchemy',25).skills.alchemy.xp).toBe(30)
 })
 it('applies trade-offs to costs, recovery, price and travel duration',()=>{
  expect(adjustedCosts(['oldWound','acrobat'],{stamina:-20}).stamina).toBe(-23)
  expect(adjustedRecovery(['wanderer'],{stamina:30,health:-5},['rest'])).toEqual({stamina:24,health:-5})
  expect(adjustedRecovery(['wanderer'],{stamina:30},[])).toEqual({stamina:30})
  expect(adjustedTravelTime(['wanderer'],25,['travel'])).toBe(20)
  expect(adjustedPrice(['merchant'],100)).toBe(85)
  expect(traitPercent(['robust'],'foodNeed')).toBe(125)
 })
})
describe('trait narrative integration',()=>{
 it('charges displayed modified time and stamina and recovers at trait-adjusted rates',()=>{
  const person=newSession('A','unbound',undefined,['wanderer','oldWound'])
  const climb=scenes.crossroads.actions[1]
  expect(actionCosts(person,climb)).toMatchObject({minutes:20,resources:{stamina:-25}})
  const ridge=applyAction(person,climb)
  expect(ridge.minute).toBe(500);expect(ridge.character.resources.stamina.current).toBe(75)
  const resting={...ridge,scene:'shelter' as const}
  expect(applyAction(resting,scenes.shelter.actions[0]).character.resources.stamina.current).toBe(99)
 })
 it('uses in-world day/night and skill XP in the actual resolved check',()=>{
  const action=scenes.crossroads.actions.find(a=>a.check)!
  const s=newSession('A','unbound',undefined,['nocturnal'])
  const day=applyAction(s,action,()=>11),night=applyAction({...s,minute:1200},action,()=>11)
  expect(day.rolls[0].check.total).toBe(11)
  expect(night.rolls[0].check.total).toBe(15)
  expect(night.rolls[0].check.request.modifiers).toContainEqual({label:'Nocturnal (night)',value:2})
 })
 it('uses mercy context on a narrative check',()=>{
  const s=newSession('A','unbound',undefined,['compassionate'])
  const action=scenes.shelter.actions.find(a=>a.check?.id==='shelter.bandages')!
  const next=applyAction(s,action,()=>10)
  expect(next.rolls[0].check.outcome).toBe('success')
  expect(next.rolls[0].check.request.modifiers).toContainEqual({label:'Compassionate (mercy)',value:2})
 })
})
