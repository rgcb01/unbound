import {useState} from 'react'
import {DICE,MODES,OUTCOMES,rollDice,performCheck,probabilities,type Die,type RollMode,type CheckResult,type DiceResult} from '../engine/dice'

const label:Record<CheckResult['outcome'],string>={'critical-success':'Critical success',success:'Success',partial:'Partial success',failure:'Failure','critical-failure':'Critical failure'}
const signed=(n:number)=>n>=0?`+${n}`:String(n)
export function CheckDisplay({result}:{result:CheckResult}){
 return <div className="check-result"><div className="check-head"><strong>{result.request.skill}</strong><span className={'outcome '+result.outcome}>{label[result.outcome]}</span></div><div className="dice-faces">{result.faces.map((n,i)=><span key={i} className={n===result.kept?'kept':'discarded'}>{n}</span>)}</div><p className="calculation">{result.kept} {result.request.modifiers.map(m=>signed(m.value)).join(' ')} = <strong>{result.total}</strong> · DC {result.request.dc}</p><p className="muted">{result.request.mode}{result.request.modifiers.length?' · '+result.request.modifiers.map(m=>`${m.label} ${signed(m.value)}`).join(' · '):''}</p></div>
}
type LabRoll={kind:'check';result:CheckResult}|{kind:'pool';result:DiceResult}
export function DiceLab(){
 const [mode,setMode]=useState<RollMode>('normal'),[dc,setDc]=useState(15),[bonus,setBonus]=useState(3),[partial,setPartial]=useState(false)
 const [sides,setSides]=useState<Die>(6),[count,setCount]=useState(2),[poolBonus,setPoolBonus]=useState(0)
 const [history,setHistory]=useState<LabRoll[]>([])
 const request={skill:'Test check',dc,mode,modifiers:[{label:'Test modifier',value:bonus}],allowPartial:partial}
 const odds=probabilities(request)
 function append(roll:LabRoll){setHistory(old=>[roll,...old])}
 return <section className="dice-lab" id="dice-lab" aria-label="Dice laboratory"><h2>Dice laboratory</h2><p>Configure a check or roll a dice pool. Results remain local to this laboratory.</p>
 <div className="lab-grid"><article><h3>D20 ability check</h3><div className="dice-controls">
 <label>Difficulty <input type="number" min={1} max={100} value={dc} onChange={e=>setDc(Math.max(1,Math.min(100,Math.trunc(Number(e.target.value)||1))))}/></label>
 <label>Modifier <input type="number" min={-100} max={100} value={bonus} onChange={e=>setBonus(Math.max(-100,Math.min(100,Math.trunc(Number(e.target.value)||0))))}/></label>
 <label>Roll mode <select value={mode} onChange={e=>setMode(e.target.value as RollMode)}>{MODES.map(m=><option key={m}>{m}</option>)}</select></label>
 <label className="check-label"><input type="checkbox" checked={partial} onChange={e=>setPartial(e.target.checked)}/> Allow partial success</label>
 </div><div className="probabilities">{OUTCOMES.map(o=><div key={o}><span>{label[o]}</span><span>{(odds[o]*100).toFixed(2)}%</span></div>)}</div><button className="primary" onClick={()=>append({kind:'check',result:performCheck(request)})}>Roll check</button></article>
 <article><h3>Dice pool</h3><div className="dice-controls"><label>Dice <select value={sides} onChange={e=>setSides(Number(e.target.value) as Die)}>{DICE.map(d=><option key={d} value={d}>D{d}</option>)}</select></label><label>Count <input type="number" min={1} max={100} value={count} onChange={e=>setCount(Math.max(1,Math.min(100,Math.trunc(Number(e.target.value)||1))))}/></label><label>Modifier <input type="number" min={-100} max={100} value={poolBonus} onChange={e=>setPoolBonus(Math.max(-100,Math.min(100,Math.trunc(Number(e.target.value)||0))))}/></label></div><button className="primary" onClick={()=>append({kind:'pool',result:rollDice(sides,count,[{label:'Test modifier',value:poolBonus}])})}>Roll dice</button></article></div>
 <div className="history-head"><h3>Roll history ({history.length})</h3><button disabled={!history.length} onClick={()=>setHistory([])}>Clear history</button></div>
 <div className="roll-history" aria-live="polite">{history.length===0?<p className="muted">No rolls yet.</p>:history.map((r,i)=>r.kind==='check'?<CheckDisplay key={history.length-i} result={r.result}/>:<div className="check-result" key={history.length-i}><strong>{r.result.faces.length}D{r.result.sides}</strong><p>{r.result.faces.join(' + ')} = {r.result.subtotal} {r.result.modifiers.map(m=>signed(m.value)).join(' ')} = <strong>{r.result.total}</strong></p></div>)}</div>
 </section>
}
