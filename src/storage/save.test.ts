import {describe,it,expect} from 'vitest'
import {newSession} from '../engine/session'
import {loadSession,saveSession,SAVE_KEY,type SaveStore} from './save'
const store=():SaveStore=>{const map=new Map<string,string>();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>{map.set(k,v)},removeItem:k=>{map.delete(k)}}}
describe('local save',()=>{
 it('reports missing saves',()=>expect(loadSession(store())).toEqual({kind:'empty'}))
 it('round trips a session',()=>{const s=store(),session=newSession('Nara');saveSession(s,session);expect(loadSession(s)).toEqual({kind:'ok',session})})
 it('rejects malformed JSON',()=>{const s=store();s.setItem(SAVE_KEY,'{');expect(loadSession(s).kind).toBe('error')})
 it('rejects unknown versions and scenes',()=>{const s=store();for(const patch of [{version:2},{scene:'unknown'}]){s.setItem(SAVE_KEY,JSON.stringify({...newSession('Nara'),...patch}));expect(loadSession(s).kind).toBe('error')}})
 it('reports storage access failure',()=>expect(loadSession({...store(),getItem:()=>{throw Error('blocked')}}).kind).toBe('error'))
})
