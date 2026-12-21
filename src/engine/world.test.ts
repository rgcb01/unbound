import {describe,expect,it} from 'vitest'
import {scenario} from '../features/AdventureLab'
import {scenes} from '../content/demo'
import {applyAction,isAvailable,type Session} from './session'
import {isWorld} from './world'
const step=(s:Session,label:string,face=20)=>applyAction(s,scenes[s.scene].actions.find(a=>a.label===label)!,()=>face)
const home=(s:Session)=>{if(s.scene==='store')throw Error('unresolved');if(s.scene==='keeper')s=step(s,'Step outside');s=step(s,'Return to the east road');s=step(s,'Return to Riverwood');return step(s,'Visit the mill foreman')}
describe('Riverwood adventure',()=>{
 it.each([['Persuade Voss to release the courier','negotiated'],['Pay the disputed toll','paid'],['Intimidate Voss into releasing Ren','intimidated']])('resolves with %s', (label,resolution)=>{
  const before=scenario('keeper'),s=step(before,label);expect(s.world.resolution).toBe(resolution);expect(s.character.coins).toBe(before.character.coins-(resolution==='paid'?5:0));const claim=home(s),done=step(claim,'Claim the reward');expect(done.character.coins).toBe(claim.character.coins+20);expect(done.world.quest).toBe('completed');expect(isAvailable(done,scenes.steward.actions.find(a=>a.label==='Claim the reward')!)).toBe(false)
 })
 it('resolves with evidence and persists the actual reward',()=>{const s=scenario('reward');expect(s.world.resolution).toBe('evidence');expect(step(s,'Claim the reward').world.quest).toBe('completed')})
 it('resolves by stealth',()=>{let s=scenario('accepted');s=step(step(s,'Follow the east road'),'Approach the tollhouse');s=step(s,'Sneak around the back');s=step(s,'Escort Ren through the hidden passage');expect(s.world.resolution).toBe('stealth')})
 it('resolves by repair only after receiving advice',()=>{let s=scenario('accepted');s=step(s,'Visit the smithy');s=step(s,'Ask how to open the old latch');s=step(s,'Return to the village square');s=step(step(s,'Follow the east road'),'Approach the tollhouse');s=step(s,'Free the jammed latch');s=step(s,'Open the service gate and escort Ren home');expect(s.world.resolution).toBe('repair')})
 it('failed stealth preserves alternatives and modifies social checks',()=>{let s=scenario('failed');expect(s.world.flags).toContain('suspicious');expect(s.world.resolution).toBeNull();s=step(s,'Speak with the toll keeper');s=step(s,'Persuade Voss to release the courier');expect(s.rolls.at(-1)?.check.request.modifiers).toContainEqual({label:'NPC trust',value:-1});expect(s.world.resolution).toBe('negotiated')})
 it('can solve before accepting and then claim',()=>{let s=scenario('village');s=step(step(s,'Follow the east road'),'Approach the tollhouse');s=step(s,'Speak with the toll keeper');s=step(s,'Persuade Voss to release the courier');s=home(s);expect(s.world.quest).toBe('unknown');s=step(s,'Ask about the missing grain');s=step(s,'Accept the contract');expect(step(s,'Claim the reward').world.quest).toBe('completed')})
 it('rejects invalid world state and cross-scene actions',()=>{const s=scenario('village');expect(isWorld({...s.world,quest:'completed'})).toBe(false);expect(()=>applyAction(s,scenes.keeper.actions[0])).toThrow()})
})
