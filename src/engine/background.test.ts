import {describe,it,expect} from 'vitest'
import {ORIGINS,REGIONS,PROFESSIONS,DEFAULT_BACKGROUND,LEGACY_BACKGROUND,ORIGIN_DATA,startingKit,backgroundCheck,type Background} from './background'
import {ANCESTRIES,contextualCheck} from './ancestry'
import {createCharacter,isCharacter,gainSkillXp,withSkillModifier} from './character'
import {performCheck} from './dice'
import {newSession,applyAction,isAvailable} from './session'
import {scenes} from '../content/demo'
const trader:Background={origin:'caravan',region:'centralPlains',profession:'merchant'}
describe('background systems',()=>{
 it('supports all 18,000 ancestry, origin, region and profession combinations at level one',()=>{
  expect(ORIGINS).toHaveLength(12);expect(REGIONS).toHaveLength(10);expect(PROFESSIONS).toHaveLength(15)
  let count=0
  for(const origin of ORIGINS)for(const region of REGIONS)for(const profession of PROFESSIONS)for(const heritage of ANCESTRIES){
    const c=createCharacter(heritage,{origin,region,profession})
    if(!isCharacter(c)||c.level!==1||c.levelXp!==0)throw Error('Invalid starting combination.')
    count++
  }
  expect(count).toBe(18000)
 })
 it('stacks ancestry, origin, and profession starting skill ranks without free level-ups',()=>{
  const c=createCharacter('heartlander',trader)
  expect(c.skills.speech.rank).toBe(40);expect(c.level).toBe(1);expect(c.levelXp).toBe(0)
  const trained=gainSkillXp(c,'speech',60)
  expect(trained.skills.speech.rank).toBe(41);expect(trained.levelXp).toBe(1);expect(isCharacter(trained)).toBe(true)
 })
 it('stacks relevant context modifiers and no unrelated modifiers',()=>{
  const c=createCharacter('heartlander',trader),base=withSkillModifier(c,'speech',{skill:'Speech',dc:15,mode:'normal',modifiers:[]})
  const matched=backgroundCheck(trader,contextualCheck('heartlander',base,['negotiation']),['negotiation'])
  expect(performCheck(matched,()=>10).total).toBe(16)
  expect(performCheck(backgroundCheck(trader,base,['arcane']),()=>10).total).toBe(12)
 })
 it('merges duplicated starter possessions',()=>expect(startingKit({origin:'outlaw',region:'deepwood',profession:'thief'})).toContainEqual({name:'Dark cloak',quantity:2}))
 it('preserves origin independence from profession and region',()=>{
  const s=newSession('A','orc',{origin:'prisoner',region:'sunlands',profession:'scholar'})
  expect(s.scene).toBe('shelter');expect(s.character.coins).toBe(2);expect(s.journal[0]).toBe(ORIGIN_DATA.prisoner.intro);expect(s.character.skills.enchanting.rank).toBe(25)
 })
 it('validates background IDs and prevents baselines from being falsified',()=>{
  const c=createCharacter('heartlander',trader)
  expect(isCharacter({...c,background:LEGACY_BACKGROUND})).toBe(false)
  expect(()=>createCharacter('heartlander',{...DEFAULT_BACKGROUND,origin:'invalid' as Background['origin']})).toThrow()
  expect(isCharacter({...c,coins:-1})).toBe(false)
 })
})
describe('background narrative and purse',()=>{
 it('exposes context-specific options to the right origin and profession',()=>{
  const caravan=scenes.crossroads.actions.find(a=>a.requiresOrigin==='caravan')!
  const scholar=scenes.crossroads.actions.find(a=>a.requiresProfession==='scholar')!
  expect(isAvailable(newSession('A','heartlander',trader),caravan)).toBe(true)
  expect(isAvailable(newSession('A'),caravan)).toBe(false)
  expect(isAvailable(newSession('A','heartlander',{...trader,profession:'scholar'}),scholar)).toBe(true)
  expect(isAvailable(newSession('A','heartlander',trader),scholar)).toBe(false)
 })
 it('spends real coins on shelter warmth, blocks missing funds and preserves previous state',()=>{
  const action=scenes.shelter.actions.find(a=>a.coinCost)!
  const s=newSession('A','heartlander',{origin:'prisoner',region:'riverlands',profession:'untrained'})
  const next=applyAction(s,action)
  expect(s.character.coins).toBe(2);expect(next.character.coins).toBe(0);expect(next.minute).toBe(s.minute+10)
  expect(()=>applyAction(next,action)).toThrow('Not enough coin.')
 })
})
