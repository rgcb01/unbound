import {describe,expect,it} from 'vitest'
import {prologuePreset} from '../features/PrologueLab'
import {scenes} from '../content/demo'
import {applyAction,isAvailable,type Session} from './session'
const step=(s:Session,label:string,face=20)=>applyAction(s,scenes[s.scene].actions.find(a=>a.label===label)!,()=>face)
describe('branching prologue',()=>{
 it('starts in detention and can leave with legally cleared papers',()=>{let s=prologuePreset('holding');expect(s.scene).toBe('holding');s=step(s,'Ask the guard why you were detained');s=step(s,'Attend the hearing');s=step(s,'Explain your origin and ask for release');expect(s.world.flags).toContain('clearedPapers');expect(s.rolls.at(-1)?.check.request.modifiers).toContainEqual({label:'NPC trust',value:1});s=step(s,'Join Elric’s organized evacuation');expect(s.scene).toBe('woodland');expect(step(s,'Follow the river to Alderbridge').scene).toBe('village')})
 it('a failed hearing and bridge never end the journey',()=>{const s=prologuePreset('bridge');expect(s.scene).toBe('courtyard');expect(s.world.flags).not.toContain('clearedPapers');expect(s.character.resources.health.current).toBeLessThan(s.character.resources.health.max);expect(step(s,'Take the long maintenance road').scene).toBe('woodland')})
 it('can obtain the key and escape through the channel',()=>{const s=step(prologuePreset('channel'),'Unlock the service gate with the maintenance key');expect(s.world.flags).toContain('escapedWater')})
 it('can free hands and avoid the hearing',()=>{let s=prologuePreset('holding');s=step(s,'Try to free yourself from the restraint');s=step(s,'Investigate the shaking walls');expect(s.scene).toBe('courtyard');expect(s.world.flags).toContain('freedHands')})
 it('can rescue the worker after a failed healing roll',()=>{let s=prologuePreset('cleared');s=step(s,'Search the infirmary for survivors');s=step(s,'Treat the worker and help them out',1);s=step(s,'Fetch the evacuation crew');expect(s.world.flags).toContain('rescuedWorker');expect(s.world.trust.mara).toBe(1)})
 it('can signal survivors and escape by the tower',()=>{let s=prologuePreset('cleared');s=step(s,'Climb to the signal tower');s=step(s,'Light the emergency beacon');expect(isAvailable(s,scenes.watchtower.actions[0])).toBe(false);s=step(s,'Descend the ridge path');expect(s.world.flags).toContain('escapedTower');expect(s.world.flags).toContain('litBeacon')})
})
