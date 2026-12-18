export const DICE = [4, 6, 8, 10, 12, 20, 100] as const
export type Die = typeof DICE[number]
export const MODES = ['normal', 'advantage', 'disadvantage'] as const
export type RollMode = typeof MODES[number]
export const OUTCOMES = ['critical-success','success','partial','failure','critical-failure'] as const
export type Outcome = typeof OUTCOMES[number]
export interface Modifier {readonly label:string;readonly value:number}
export type RandomSource = (sides:Die)=>number

// Rejection sampling avoids modulo bias. Inject a source for replay and tests.
export const randomFace:RandomSource = sides=>{
  const range=2**32
  const limit=range-range%sides
  const buffer=new Uint32Array(1)
  do {globalThis.crypto.getRandomValues(buffer)} while(buffer[0]>=limit)
  return buffer[0]%sides+1
}
export interface DiceResult {
  readonly sides:Die; readonly faces:readonly number[]; readonly modifiers:readonly Modifier[];
  readonly subtotal:number; readonly total:number
}
export interface CheckRequest {
  readonly skill:string;readonly dc:number;readonly mode:RollMode;
  readonly modifiers:readonly Modifier[];readonly allowPartial?:boolean
}
export interface CheckResult {
  readonly request:CheckRequest;readonly faces:readonly number[];readonly kept:number;
  readonly total:number;readonly outcome:Outcome
}
export function modifierTotal(modifiers:readonly Modifier[]):number {
  if(!Array.isArray(modifiers)||modifiers.length>20||modifiers.some(m=>!m||typeof m.label!=='string'||!m.label.trim()||m.label.length>80||!Number.isInteger(m.value)||Math.abs(m.value)>100))
    throw new Error('Invalid modifiers.')
  return modifiers.reduce((sum,m)=>sum+m.value,0)
}
function face(sides:Die,source:RandomSource):number {
  const value=source(sides)
  if(!Number.isInteger(value)||value<1||value>sides)throw new Error('Random source returned an invalid face.')
  return value
}
function copyModifiers(modifiers:readonly Modifier[]):Modifier[] {return modifiers.map(m=>({...m}))}
export function rollDice(sides:Die,count=1,modifiers:readonly Modifier[]=[],source:RandomSource=randomFace):DiceResult {
  if(!DICE.includes(sides)||!Number.isInteger(count)||count<1||count>100)throw new Error('Invalid dice pool.')
  const bonus=modifierTotal(modifiers)
  const faces=Array.from({length:count},()=>face(sides,source))
  const subtotal=faces.reduce((a,b)=>a+b,0)
  return {sides,faces,modifiers:copyModifiers(modifiers),subtotal,total:subtotal+bonus}
}
function validateRequest(request:CheckRequest):number {
  if(!request||typeof request.skill!=='string'||!request.skill.trim()||request.skill.length>80||!Number.isInteger(request.dc)||request.dc<1||request.dc>100||!MODES.includes(request.mode)||(request.allowPartial!==undefined&&typeof request.allowPartial!=='boolean'))
    throw new Error('Invalid check.')
  return modifierTotal(request.modifiers)
}
export function classify(kept:number,total:number,dc:number,allowPartial=false):Outcome {
  if(kept===20)return 'critical-success'
  if(kept===1)return 'critical-failure'
  if(total>=dc)return 'success'
  if(allowPartial&&total>=dc-2)return 'partial'
  return 'failure'
}
export function performCheck(request:CheckRequest,source:RandomSource=randomFace):CheckResult {
  const bonus=validateRequest(request)
  const faces=Array.from({length:request.mode==='normal'?1:2},()=>face(20,source))
  const kept=request.mode==='advantage'?Math.max(...faces):request.mode==='disadvantage'?Math.min(...faces):faces[0]
  const total=kept+bonus
  return {request:{...request,modifiers:copyModifiers(request.modifiers)},faces,kept,total,outcome:classify(kept,total,request.dc,request.allowPartial)}
}
export function probabilities(request:CheckRequest):Record<Outcome,number> {
  const bonus=validateRequest(request)
  const counts:Record<Outcome,number>={'critical-success':0,success:0,partial:0,failure:0,'critical-failure':0}
  const n=request.mode==='normal'?1:20
  for(let a=1;a<=20;a++)for(let b=1;b<=n;b++){
    const kept=request.mode==='advantage'?Math.max(a,b):request.mode==='disadvantage'?Math.min(a,b):a
    counts[classify(kept,kept+bonus,request.dc,request.allowPartial)]++
  }
  for(const outcome of OUTCOMES)counts[outcome]/=20*n
  return counts
}
export function isCheckResult(value:unknown):value is CheckResult {
  try {
    if(typeof value!=='object'||value===null)return false
    const r=value as CheckResult
    if(!Array.isArray(r.faces))return false
    let i=0
    const replay=performCheck(r.request,()=>r.faces[i++])
    return r.faces.length===replay.faces.length&&r.kept===replay.kept&&r.total===replay.total&&r.outcome===replay.outcome
  }catch{return false}
}
