import {describe,it,expect} from 'vitest'
import {DICE,rollDice,performCheck,probabilities,isCheckResult,randomFace,type CheckRequest} from './dice'
const check:CheckRequest={skill:'Speech',dc:15,mode:'normal',modifiers:[{label:'Training',value:3}]}
const sequence=(...faces:number[])=>()=>{const f=faces.shift();if(f===undefined)throw Error('Unexpected roll');return f}
describe('dice engine',()=>{
 it.each(DICE)('supports D%i with a deterministic source',die=>{const r=rollDice(die,2,[{label:'Damage',value:-1}],sequence(1,die));expect(r.faces).toEqual([1,die]);expect(r.total).toBe(die)})
 it('produces valid random faces for all dice',()=>{for(const die of DICE)for(let i=0;i<50;i++){const r=randomFace(die);expect(r).toBeGreaterThanOrEqual(1);expect(r).toBeLessThanOrEqual(die);expect(Number.isInteger(r)).toBe(true)}})
 it('checks the exact difficulty boundary',()=>{expect(performCheck(check,sequence(12)).outcome).toBe('success');expect(performCheck(check,sequence(11)).outcome).toBe('failure')})
 it('keeps high on advantage and low on disadvantage',()=>{expect(performCheck({...check,mode:'advantage'},sequence(7,18))).toMatchObject({faces:[7,18],kept:18,total:21,outcome:'success'});expect(performCheck({...check,mode:'disadvantage'},sequence(18,7))).toMatchObject({faces:[18,7],kept:7,total:10,outcome:'failure'})})
 it('uses the kept natural die for criticals, even with opposing modifiers',()=>{expect(performCheck({...check,dc:100,mode:'advantage'},sequence(1,20)).outcome).toBe('critical-success');expect(performCheck({...check,dc:1,mode:'disadvantage'},sequence(20,1)).outcome).toBe('critical-failure')})
 it('supports optional partial results within two points',()=>{const p={...check,allowPartial:true};expect(performCheck(p,sequence(10)).outcome).toBe('partial');expect(performCheck(p,sequence(9)).outcome).toBe('failure')})
 it('rejects invalid dice, counts, source values, requests and modifiers',()=>{expect(()=>rollDice(6,0)).toThrow();expect(()=>rollDice(6,1,[],sequence(7))).toThrow();expect(()=>performCheck({...check,dc:0},sequence(12))).toThrow();expect(()=>performCheck({...check,modifiers:[{label:'invalid',value:NaN}]})).toThrow()})
 it('calculates exact success odds for each mode',()=>{for(const [mode,target] of [['normal',.45],['advantage',.6975],['disadvantage',.2025]] as const){const p=probabilities({...check,mode});expect(p.success+p['critical-success']).toBeCloseTo(target);expect(Object.values(p).reduce((a,b)=>a+b,0)).toBeCloseTo(1)}})
 it('snapshots modifier data and detects a forged result',()=>{const modifiers=[{label:'Bonus',value:3}];const r=performCheck({...check,modifiers},sequence(12));modifiers[0].value=99;expect(r.request.modifiers[0].value).toBe(3);expect(isCheckResult(r)).toBe(true);expect(isCheckResult({...r,total:100})).toBe(false)})
})
