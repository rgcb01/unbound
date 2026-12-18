import {describe,it,expect} from 'vitest'
import {createBattle,battleAction,combatBlocked,isCombat,current,attackPreview,type Battle} from './combat'
import {newSession,startEncounter,playCombat,finishEncounter,isAvailable} from '../engine/session'
import {DEFAULT_BACKGROUND} from '../engine/background'
import {addItem,equip} from '../engine/inventory'
import {adjustResources} from '../engine/character'
const init=(gear='Iron sword'):Battle=>{const s=newSession('Tester','heartlander',DEFAULT_BACKGROUND);let inventory=equip(addItem(s.inventory,gear,s.character.traits),gear);let n=0;return createBattle(s.character,inventory,s.name,'yard',sides=>n++===0?sides:1)}
const adjacent=(b:Battle):Battle=>({...b,combat:{...b.combat,fighters:b.combat.fighters.map(u=>u.id==='enemy'?{...u,position:{x:0,y:6}}:u)}})
const max=(sides:number)=>sides
describe('tactical combat',()=>{
 it('rolls initiative for all sides and validates initial state',()=>{const b=init();expect(current(b.combat).id).toBe('player');expect(b.combat.initiative.map(i=>i.face)).toEqual([20,1,1,1]);expect(isCombat(b.combat,b.character,b.inventory)).toBe(true)})
 it('enforces range, spends stamina, applies damage, and limits actions',()=>{const b=adjacent(init());expect(combatBlocked(b,{kind:'attack',target:'enemy2'})).toBeTruthy();const r=battleAction(b,{kind:'attack',target:'enemy'},max);expect(r.character.resources.stamina.current).toBe(b.character.resources.stamina.current-5);expect(r.combat.fighters.find(u=>u.id==='enemy')!.hp).toBe(2);expect(r.combat.log.at(-1)?.damageFace).toBe(6);expect(r.combat.log.at(-1)?.check?.kept).toBe(20);expect(()=>battleAction(r,{kind:'attack',target:'enemy'},max)).toThrow()})
 it('preview exactly predicts all 20 attack faces and does not consume resources',()=>{
  const b=adjacent(init()),action={kind:'attack' as const,target:'enemy'},before=JSON.stringify(b)
  const p=attackPreview(b,action)
  expect(p.blocked).toBeUndefined();expect(p.cost).toBe(5);expect(p.distance).toBe(1);expect(p.check?.sight).toBe(true)
  let hits=0,crits=0
  for(let face=1;face<=20;face++){
   let n=0;const r=battleAction(b,action,sides=>n++===0?face:sides)
   const l=r.combat.log.at(-1)!;expect(l.check?.request).toEqual(p.check?.request)
   if(l.damage){hits++;expect(l.damage).toBeLessThanOrEqual(p.check!.criticalMax)}
   if(l.check?.outcome==='critical-success')crits++
  }
  expect(p.check?.hit).toBeCloseTo(hits/20);expect(p.check?.critical).toBeCloseTo(crits/20)
  expect(JSON.stringify(b)).toBe(before)
 })
 it('previews brace, armor, range and spent actions without claiming they are legal',()=>{
  const b=adjacent(init()),a={kind:'attack' as const,target:'enemy'},base=attackPreview(b,a)
  const braced={...b,combat:{...b.combat,fighters:b.combat.fighters.map(u=>u.id==='enemy'?{...u,guard:true}:u)}}
  const p=attackPreview(braced,a);expect(p.check!.request.dc).toBe(base.check!.request.dc+2);expect(p.check!.damageMax).toBe(base.check!.damageMax-2)
  expect(attackPreview(init(),a).blocked).toBeTruthy()
  expect(attackPreview(battleAction(b,a,max),a).blocked).toBe('Action already spent.')
  const magic=attackPreview(b,{kind:'bolt',target:'enemy'});expect(magic.cost).toBe(15);expect(magic.range).toBe(5)
 })
 it('a failed attack spends resources and logs dice without damage',()=>{const b=adjacent(init()),r=battleAction(b,{kind:'attack',target:'enemy'},()=>1);expect(r.combat.fighters.find(u=>u.id==='enemy')!.hp).toBe(18);expect(r.combat.log.at(-1)?.check?.outcome).toBe('critical-failure');expect(r.combat.acted).toBe(true)})
 it('uses actual gear, bow ammo and arcane spell costs',()=>{let b=adjacent(init('Hunting bow'));expect(combatBlocked(b,{kind:'attack',target:'enemy'})).toBe('No ammunition.');b={...b,inventory:addItem(b.inventory,'Arrow bundle',[])};const r=battleAction(b,{kind:'attack',target:'enemy'},max);expect(r.inventory.items.Arrow).toBe(4);expect(r.inventory.items['Arrow bundle']).toBeUndefined();const m=battleAction(b,{kind:'bolt',target:'enemy'},max);expect(m.character.resources.magicka.current).toBe(b.character.resources.magicka.current-15)})
 it('shows enemy and ally dice after a player end turn',()=>{let b=adjacent(init());b=battleAction(b,{kind:'end'},max);expect(current(b.combat).id).toBe('player');expect(b.combat.round).toBe(2);expect(b.combat.log.some(l=>l.text.includes('Looting raider')&&l.check)).toBe(true);expect(b.combat.fighters.find(u=>u.id==='player')!.hp).toBe(b.character.resources.health.current);expect(isCombat(b.combat,b.character,b.inventory)).toBe(true)})
 it('heals with magicka and one action; brace reduces incoming damage',()=>{let b=adjacent(init());b={...b,character:adjustResources(b.character,{health:-30}),combat:{...b.combat,fighters:b.combat.fighters.map(u=>u.id==='player'?{...u,hp:u.hp-30}:u)}};const r=battleAction(b,{kind:'heal'},max);expect(r.character.resources.health.current).toBe(b.character.resources.health.current+14);expect(r.combat.acted).toBe(true);const guard=battleAction(b,{kind:'guard'},max);expect(guard.combat.fighters[0].guard).toBe(true);const plain=battleAction(b,{kind:'end'},max),braced=battleAction(guard,{kind:'end'},max);expect(braced.character.resources.health.current).toBeGreaterThanOrEqual(plain.character.resources.health.current)})
 it('victory grants real one-time gear and allows returning to narrative',()=>{let b=adjacent(init());b={...b,combat:{...b.combat,fighters:b.combat.fighters.map(u=>u.faction==='enemy'?{...u,hp:u.id==='enemy'?1:0}:u)}};const win=battleAction(b,{kind:'attack',target:'enemy'},max);expect(win.combat.status).toBe('won');expect(win.combat.loot['Iron dagger']).toBe(1);const got=battleAction(win,{kind:'loot',item:'Iron dagger'},max);expect(got.inventory.items['Iron dagger']).toBe(1);expect(()=>battleAction(got,{kind:'loot',item:'Iron dagger'},max)).toThrow();const s={...newSession('Tester','heartlander',DEFAULT_BACKGROUND),scene:'courtyard' as const,...got};expect(finishEncounter(s).world.flags).toContain('skirmishWon')})
 it('withdraws only at the south edge, and cannot repeat the encounter',()=>{let n=0;let s=startEncounter({...newSession('Tester','heartlander',DEFAULT_BACKGROUND),scene:'courtyard'},sides=>n++===0?sides:1);expect(()=>playCombat(s,{kind:'retreat'})).toThrow();s=playCombat(s,{kind:'move',to:{x:1,y:7}});s=playCombat(s,{kind:'retreat'});const done=finishEncounter(s);expect(done.world.flags).toContain('skirmishRetreated');expect(done.combat).toBeUndefined();expect(()=>startEncounter(done)).toThrow()})
 it('defeat is terminal rather than allowing a free reset',()=>{let b=adjacent(init());b={...b,character:adjustResources(b.character,{health:-(b.character.resources.health.current-1)}),combat:{...b.combat,fighters:b.combat.fighters.map(u=>u.id==='player'?{...u,hp:1}:u.id==='ally'?{...u,hp:0}:u)}};const result=battleAction(b,{kind:'end'},max);expect(result.combat.status).toBe('lost');expect(result.character.resources.health.current).toBe(0);expect(combatBlocked(result,{kind:'end'})).toBeTruthy()})
 it('rejects corrupted combat state',()=>{const b=init();expect(isCombat({...b.combat,remaining:99},b.character,b.inventory)).toBe(false);expect(isCombat({...b.combat,initiative:[]},b.character,b.inventory)).toBe(false)})
})
