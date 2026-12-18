import {describe,it,expect} from 'vitest'
import {DEITY_IDS,DEITIES,createFaith,isFaith,baseDevotion,scaledDevotion,applyDeed,convertFaith,religiousCheck,blessingStrength} from './religion'
import {performCheck} from './dice'
import {newSession,applyAction,changeFaith,blockedReason,isAvailable} from './session'
import {scenes} from '../content/demo'
describe('religious systems',()=>{
 it('contains 15 distinct deities with valid dogmas and a neutral path',()=>{
  expect(DEITY_IDS).toHaveLength(15)
  for(const id of DEITY_IDS){const d=DEITIES[id];expect(d.approves.length).toBeGreaterThan(0);expect(d.forbids.length).toBeGreaterThan(0);expect(d.approves.some(a=>d.forbids.includes(a))).toBe(false);expect(isFaith(createFaith(id))).toBe(true)}
  const none=createFaith();expect(applyDeed(none,'prayer',480)).toBe(none);expect(none.favor).toBe(0)
 })
 it('evaluates the same deed differently for different deities',()=>{
  expect(baseDevotion('justicar','theft')).toBe(-15);expect(baseDevotion('veiledHand','theft')).toBe(8);expect(baseDevotion('archivist','theft')).toBe(0)
 })
 it('gives each positive deed favor once per in-world day, but repeated violations still count',()=>{
  const initial=createFaith('hearthkeeper'),first=applyDeed(initial,'prayer',480),second=applyDeed(first,'prayer',700)
  expect(first.favor).toBe(25);expect(second).toBe(first);expect(applyDeed(second,'prayer',1920).favor).toBe(30)
  const mercy=applyDeed(second,'mercy',710);expect(mercy.favor).toBe(33);expect(applyDeed(mercy,'cruelty',720).favor).toBe(18);expect(applyDeed(applyDeed(mercy,'cruelty',720),'cruelty',730).favor).toBe(3)
 })
 it('connects Devout to both actual gains and losses',()=>{
  expect(scaledDevotion('justicar','prayer',['devout'])).toBe(6);expect(scaledDevotion('justicar','mercy',['devout'])).toBe(10);expect(scaledDevotion('justicar','cruelty',['devout'])).toBe(-23)
  expect(applyDeed(createFaith('justicar'),'prayer',480,['devout']).favor).toBe(26)
 })
 it('bounds favor and validates the bounded chronological history',()=>{
  let f=createFaith('justicar')
  for(let day=0;day<45;day++)f=applyDeed(f,'protect',day*1440)
  expect(f.favor).toBe(100);expect(f.history).toHaveLength(30);expect(isFaith(f)).toBe(true)
  for(let i=0;i<10;i++)f=applyDeed(f,'cruelty',45*1440+i)
  expect(f.favor).toBe(0);expect(isFaith(f)).toBe(true)
  expect(isFaith({...f,favor:101})).toBe(false);expect(isFaith({...f,favor:1})).toBe(false)
 })
 it('unlocks only matching blessings at 50 and 75 and removes them after loss',()=>{
  const r={skill:'Test',dc:15,mode:'normal' as const,modifiers:[]}
  let f=createFaith('archivist')
  for(let day=0;day<4;day++)f=applyDeed(f,'study',day*1440)
  expect(f.favor).toBe(52);expect(blessingStrength(f)).toBe(1)
  expect(performCheck(religiousCheck(f,r,['arcane']),()=>14).total).toBe(15);expect(religiousCheck(f,r,['cold'])).toBe(r)
  for(let day=4;day<7;day++)f=applyDeed(f,'study',day*1440)
  expect(f.favor).toBe(76);expect(blessingStrength(f)).toBe(2)
  f=applyDeed(f,'deception',7*1440);f=applyDeed(f,'deception',7*1440+1)
  expect(blessingStrength(f)).toBe(0)
 })
 it('conversion starts at low favor and is limited to one per day',()=>{
  const f=convertFaith(createFaith('justicar'),'archivist',480)
  expect(f.favor).toBe(10);expect(f.history).toHaveLength(0);expect(()=>convertFaith(f,'none',500)).toThrow()
  const none=convertFaith(f,'none',1920);expect(none.favor).toBe(0);expect(isFaith(none)).toBe(true)
 })
})
describe('religion integrated into the journey',()=>{
 it('prayer is available to followers only, advances time, and blocks a second daily attempt',()=>{
  const prayer=scenes.shelter.actions.find(a=>a.dailyPrayer)!
  const ordinary=newSession('A');expect(isAvailable(ordinary,prayer)).toBe(false)
  const s={...newSession('A','unbound',undefined,['devout'],'hearthkeeper'),scene:'shelter' as const}
  const next=applyAction(s,prayer);expect(next.minute).toBe(485);expect(next.character.faith.favor).toBe(26);expect(next.journal.at(-1)).toContain('favor +6')
  expect(blockedReason(next,prayer)).toBe('Already prayed today.');expect(()=>applyAction(next,prayer)).toThrow()
  expect(applyAction({...next,minute:1920},prayer).character.faith.favor).toBe(32)
 })
 it('rewards successful charitable actions but not failed checks',()=>{
  const action=scenes.shelter.actions.find(a=>a.check?.id==='shelter.bandages')!
  const s={...newSession('A','unbound',undefined,[],'hearthkeeper'),scene:'shelter' as const}
  expect(applyAction(s,action,()=>20).character.faith.favor).toBe(28)
  expect(applyAction(s,action,()=>1).character.faith.favor).toBe(20)
 })
 it('records the blessing modifier in a narrative roll and pays coin for alms',()=>{
  const s=newSession('A','unbound',{origin:'prisoner',region:'riverlands',profession:'untrained'},[],'hearthkeeper')
  let faith=s.character.faith
  for(let day=0;day<4;day++)faith=applyDeed(faith,'mercy',day*1440)
  const prepared={...s,minute:4*1440+480,character:{...s.character,faith}}
  const action=scenes.shelter.actions.find(a=>a.check?.id==='shelter.bandages')!
  const next=applyAction(prepared,action,()=>11)
  expect(next.rolls[0].check.request.modifiers).toContainEqual({label:'The Hearthkeeper blessing (mercy)',value:1});expect(next.rolls[0].check.outcome).toBe('success')
  const alms=scenes.shelter.actions.find(a=>a.deed==='alms')!
  const donated=applyAction(next,alms);expect(donated.character.coins).toBe(1);expect(donated.character.faith.favor).toBe(68)
 })
 it('allows a change of faith only at the shrine, without losing the rest of the character',()=>{
  const s=newSession('A','orc',undefined,['porter'],'justicar')
  expect(()=>changeFaith(s,'none')).toThrow('shrine')
  const converted=changeFaith({...s,scene:'shelter'},'oathforge')
  expect(converted.character.faith.favor).toBe(10);expect(converted.character.traits).toEqual(['porter']);expect(converted.character.heritage).toBe('orc')
 })
})
