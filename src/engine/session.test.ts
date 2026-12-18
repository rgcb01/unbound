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
