import {describe,it,expect} from 'vitest'
import {createCharacter,SKILLS,RESOURCE_IDS,gainSkillXp,isCharacter,xpToNext,skillModifier,skillTier,adjustResources,resourceBlock,increaseResource,withSkillModifier,experienceForOutcome} from './character'
import {performCheck} from './dice'
describe('character engine',()=>{
 it('initializes 18 distinct skills and three full resources without shared state',()=>{
   const c=createCharacter(),d=createCharacter()
   expect(SKILLS).toHaveLength(18);expect(new Set(SKILLS.map(s=>s.id)).size).toBe(18)
   for(const s of SKILLS){expect(c.skills[s.id]).toEqual({rank:15,xp:0});expect(c.skills[s.id]).not.toBe(d.skills[s.id])}
   for(const id of RESOURCE_IDS)expect(c.resources[id]).toEqual({current:100,max:100})
   expect(isCharacter(c)).toBe(true)
 })
 it('carries practice XP over rank boundaries and leaves prior state untouched',()=>{
  const base=createCharacter(),next=gainSkillXp(base,'archery',xpToNext(15)+4)
  expect(next.skills.archery).toEqual({rank:16,xp:4});expect(base.skills.archery.rank).toBe(15);expect(next.levelXp).toBe(1);expect(isCharacter(next)).toBe(true)
 })
 it('caps each skill at 100 and ignores subsequent training',()=>{
  const c=gainSkillXp(createCharacter(),'archery',100000)
  expect(c.skills.archery).toEqual({rank:100,xp:0});expect(gainSkillXp(c,'archery',100)).toBe(c);expect(isCharacter(c)).toBe(true)
 })
 it('earns level increases from skill rank gains and allocates one resource at a time',()=>{
  const c=gainSkillXp(createCharacter(),'speech',500)
  expect(c.level).toBe(3);expect(c.pendingIncreases).toBe(2)
  const d=increaseResource(adjustResources(c,{health:-25}),'health')
  expect(d.resources.health).toEqual({max:110,current:85});expect(d.pendingIncreases).toBe(1)
  expect(isCharacter(d)).toBe(true);expect(()=>increaseResource(createCharacter(),'health')).toThrow()
 })
 it('clamps resources, detects insufficient resources and rejects fractional amounts',()=>{
  const c=adjustResources(createCharacter(),{stamina:-150,magicka:500,health:-12})
  expect(c.resources.stamina.current).toBe(0);expect(c.resources.magicka.current).toBe(100);expect(c.resources.health.current).toBe(88)
  expect(resourceBlock(c,{stamina:-1})).toBe('stamina');expect(resourceBlock(c,{health:-1})).toBeUndefined()
  expect(()=>adjustResources(c,{health:1.1})).toThrow()
 })
 it('derives rank modifiers, tiers and actual check results from practice',()=>{
  const c=gainSkillXp(createCharacter(),'sneak',395)
  expect(c.skills.sneak.rank).toBe(25);expect(skillModifier(25)).toBe(1);expect(skillTier(25)).toBe('Apprentice')
  const request=withSkillModifier(c,'sneak',{skill:'Perception',dc:13,mode:'normal',modifiers:[{label:'Daylight',value:2}]})
  expect(performCheck(request,()=>10)).toMatchObject({total:13,outcome:'success'})
 })
 it('grants experience even on failure and more on success',()=>{
  expect(experienceForOutcome('failure')).toBeGreaterThan(0);expect(experienceForOutcome('success')).toBeGreaterThan(experienceForOutcome('failure'))
 })
 it('rejects invalid rank, XP, resource and level records',()=>{
  const c=createCharacter()
  expect(isCharacter({...c,level:2})).toBe(false)
  expect(isCharacter({...c,skills:{...c.skills,sneak:{rank:14,xp:0}}})).toBe(false)
  expect(isCharacter({...c,skills:{...c.skills,sneak:{rank:15,xp:35}}})).toBe(false)
  expect(isCharacter({...c,resources:{...c.resources,health:{current:101,max:100}}})).toBe(false)
  expect(isCharacter({...c,pendingIncreases:1})).toBe(false)
  expect(()=>gainSkillXp(c,'archery',-1)).toThrow()
 })
 it('validates maximum progression across all 18 skills',()=>{
  const c=SKILLS.reduce((character,s)=>gainSkillXp(character,s.id,100000),createCharacter())
  expect(Object.values(c.skills).every(s=>s.rank===100)).toBe(true)
  expect(isCharacter(c)).toBe(true)
 })
})
