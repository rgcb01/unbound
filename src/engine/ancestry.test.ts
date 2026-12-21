import {describe,it,expect} from 'vitest'
import {ANCESTRIES,HERITAGES,contextualCheck,resolveDamage,hasCapability} from './ancestry'
import {createCharacter,isCharacter,gainSkillXp,increaseResource,applyDamage,withSkillModifier} from './character'
import {performCheck} from './dice'
import {newSession,applyAction,isAvailable} from './session'
import {scenes} from '../content/demo'
describe('ancestry data and progression',()=>{
 it('initializes all ten distinct ancestries at level one with no earned ranks',()=>{
  expect(ANCESTRIES).toHaveLength(10);expect(ANCESTRIES.map(id=>HERITAGES[id].name)).toEqual(['Altmer (High Elf)','Bosmer (Wood Elf)','Dunmer (Dark Elf)','Argonian','Breton','Imperial','Khajiit','Nord','Orc (Orsimer)','Redguard']);expect(new Set(ANCESTRIES).size).toBe(10)
  for(const id of ANCESTRIES){const c=createCharacter(id);expect(c.heritage).toBe(id);expect(c.level).toBe(1);expect(c.levelXp).toBe(0);expect(isCharacter(c)).toBe(true);expect(Object.values(HERITAGES[id].affinities).reduce((a,b)=>a+b,0)).toBe(20)}
 })
 it('uses ancestry baselines when validating level advances and resource increases',()=>{
  const c=createCharacter('highElf');expect(c.skills.alteration.rank).toBe(25);expect(c.resources.magicka.max).toBe(120)
  const d=gainSkillXp(c,'alteration',500);expect(d.level).toBeGreaterThan(1)
  const e=increaseResource(d,'magicka');expect(e.resources.magicka.max).toBe(130);expect(isCharacter(e)).toBe(true)
  expect(isCharacter({...e,heritage:'unbound'})).toBe(false)
 })
 it('adds contextual modifiers once and only in relevant situations',()=>{
  const c=createCharacter('woodElf'),base=withSkillModifier(c,'archery',{skill:'Archery',dc:15,mode:'normal',modifiers:[]})
  expect(performCheck(contextualCheck('woodElf',base,['wilderness','wilderness']),()=>12).total).toBe(15)
  expect(performCheck(contextualCheck('woodElf',base,['arcane']),()=>12).total).toBe(13)
 })
 it('reduces only matching damage with deterministic rounding',()=>{
  expect(resolveDamage('northerner','frost',10)).toMatchObject({applied:7,resistance:30})
  expect(resolveDamage('northerner','fire',10).applied).toBe(10)
  expect(resolveDamage('darkElf','fire',1).applied).toBe(1)
  expect(applyDamage(createCharacter('spellborn'),'arcane',20).resources.health.current).toBe(85)
  expect(()=>resolveDamage('orc','physical',-1)).toThrow()
 })
 it('exposes only applicable capabilities',()=>{
  expect(hasCapability('marshkin','waterBreathing')).toBe(true)
  expect(hasCapability('catfolk','lowLightVision')).toBe(true)
  expect(hasCapability('heartlander','waterBreathing')).toBe(false)
 })
})
describe('narrative ancestry integration',()=>{
 it('opens an amphibious shortcut only for the appropriate heritage',()=>{
  const action=scenes.crossroads.actions.find(a=>a.requires==='waterBreathing')!
  expect(isAvailable(newSession('A','heartlander'),action)).toBe(false)
  expect(()=>applyAction(newSession('A','heartlander'),action)).toThrow()
  const next=applyAction(newSession('A','marshkin'),action)
  expect(next.scene).toBe('shelter');expect(next.minute).toBe(485);expect(next.character.resources.stamina.current).toBe(90)
 })
 it('records both skill rank and applicable heritage bonuses on the roll',()=>{
  const action=scenes.crossroads.actions.find(a=>a.check)!
  const next=applyAction(newSession('A','woodElf'),action,()=>9)
  expect(next.rolls[0].check.total).toBe(13)
  expect(next.rolls[0].check.request.modifiers).toContainEqual({label:'Bosmer (Wood Elf) affinity (wilderness)',value:2})
  expect(next.rolls[0].check.outcome).toBe('success')
 })
 it('reduces frost exposure damage in the same narrative action',()=>{
  const action=scenes.ridge.actions.find(a=>a.damage)!
  expect(applyAction(newSession('A','northerner'),action).character.resources.health.current).toBe(93)
  expect(applyAction(newSession('A','heartlander'),action).character.resources.health.current).toBe(90)
 })
})
