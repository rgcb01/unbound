import {useState} from 'react'
import {BoardView} from '../tactical/BoardView'
import {combatBoard,combatBlocked,current,type CombatAction,type Battle} from '../tactical/combat'
import {cellName,key,reachable,same,type Point} from '../tactical/board'
import {ITEMS} from '../engine/inventory'
import {CheckDisplay} from './DiceLab'
import {newSession,startEncounter,playCombat,finishEncounter,type Session} from '../engine/session'
import {DEFAULT_BACKGROUND} from '../engine/background'
import {addItem,equip} from '../engine/inventory'
export function CombatPanel({session,onAction,onFinish}:{session:Session;onAction:(a:CombatAction)=>void;onFinish:()=>void}){
 const c=session.combat!,b:Battle={combat:c,character:session.character,inventory:session.inventory},board=combatBoard(c,session.character),p=c.fighters.find(u=>u.id==='player')!
 const [selected,setSelected]=useState<Point>(p.position),[rotation,setRotation]=useState(0),[zoom,setZoom]=useState(1),[error,setError]=useState('')
 const target=c.fighters.find(u=>u.hp>0&&same(u.position,selected))
 const run=(a:CombatAction)=>{try{onAction(a);setError('')}catch(e){setError((e as Error).message)}}
 const btn=(a:CombatAction,label:string)=>{const disabled=combatBlocked(b,a);return <button key={label} title={disabled} disabled={!!disabled} onClick={()=>run(a)}>{label}</button>}
 const active=c.status==='active'
 return <section className="combat-panel" aria-label="Combat encounter">
 <div className="tactical-heading"><div><h2>{active?(c.boardId==='sanctum'?'Bronze sentinel':c.boardId==='ruin'?'Archive skirmish':'Raider skirmish'):c.status==='won'?'Victory':c.status==='lost'?'Defeat':'Withdrawn'}</h2><p>Round {c.round} · {active?current(c).name+' — active turn':c.status}</p></div><div className="camera-controls"><button aria-label="Rotate combat camera" onClick={()=>setRotation((rotation+1)%4)}>↷</button><button aria-label="Zoom combat out" onClick={()=>setZoom(Math.max(.8,zoom-.2))}>−</button><button aria-label="Zoom combat in" onClick={()=>setZoom(Math.min(1.6,zoom+.2))}>+</button></div></div>
 <div className="combat-order">{c.initiative.map(i=>{const u=c.fighters.find(u=>u.id===i.id)!;return <div key={i.id} className={(u.hp===0?'fallen ': '')+(active&&i.id===current(c).id?'active ':'')+u.faction}><strong>{u.name}</strong><small>Initiative {i.face}{i.bonus?' + '+i.bonus:''} = {i.total}</small><progress aria-label={u.name+' health'} value={u.hp} max={u.maxHp}/><small>{u.hp}/{u.maxHp} HP</small></div>})}</div>
 <div className="tactical-layout"><div className="tactical-viewport"><BoardView state={board} selected={selected} onSelect={setSelected} rotation={rotation} zoom={zoom}/><div className="tactical-legend"><span><i className="legend-player"/>You</span><span><i className="legend-ally"/>Ally</span><span><i className="legend-enemy"/>Opponent</span><span><i className="legend-move"/>Reachable</span></div></div><aside className="tactical-inspector">
 <h3>{p.name}</h3><p>{p.hp}/{p.maxHp} health · {p.armor} armor</p><p>{session.character.resources.stamina.current} stamina · {session.character.resources.magicka.current} magicka</p><p>{c.remaining} / {board.maximum} movement · {c.acted?'Action spent':'Action ready'}</p>
 {active&&<><label>Combat target<select value={key(selected)} onChange={e=>{const [x,y]=e.target.value.split(',').map(Number);setSelected({x,y})}}>{board.board.tiles.map((_,i)=>{const pos={x:i%board.board.width,y:Math.floor(i/board.board.width)},u=c.fighters.find(u=>u.hp>0&&same(u.position,pos));return <option key={i} value={key(pos)}>{cellName(pos)}{u?' · '+u.name:''}</option>})}</select></label><p>{target?.name??cellName(selected)} · {reachable(board).get(key(selected))?.cost??'—'} movement cost</p>
 {btn({kind:'move',to:selected},'Move to '+cellName(selected))}
 {btn({kind:'attack',target:target?.id??''},'Attack · '+(session.inventory.equipment.main??'Unarmed'))}
 {btn({kind:'bolt',target:target?.id??''},'Arcane bolt · 15 MP')}
 {btn({kind:'heal'},'Healing · 15 MP')}{btn({kind:'guard'},'Brace · 5 stamina')}
 {Object.keys(session.inventory.items).filter(id=>ITEMS[id].heal).map(id=>btn({kind:'item',item:id},'Use '+id))}
 {btn({kind:'retreat'},c.boardId==='sanctum'?'Withdraw at entrance B7':c.boardId==='ruin'?'Withdraw at entrance B6':'Withdraw at south edge')}{btn({kind:'end'},'End turn')}</>}
 {c.status==='won'&&<><h3>Recovered equipment</h3>{Object.entries(c.loot).map(([id,n])=><div key={id}><p>{id} ×{n}</p>{btn({kind:'loot',item:id},'Take '+id)}</div>)}<button className="primary" onClick={onFinish}>{c.boardId==='sanctum'?'Return to regulating chamber':c.boardId==='ruin'?'Return to archive hall':session.scene==='raiderParley'?'Return to evacuation passage':'Return to courtyard'}{Object.keys(c.loot).length?' (leave remaining loot)':''}</button></>}
 {c.status==='retreated'&&<button className="primary" onClick={onFinish}>{c.boardId==='sanctum'?'Return to regulating chamber':c.boardId==='ruin'?'Return to archive hall':session.scene==='raiderParley'?'Return to evacuation passage':'Return to courtyard'}</button>}{c.status==='lost'&&<p>Your journey has ended. Start a new journey from the menu.</p>}{error&&<p role="alert">{error}</p>}
 </aside></div>
 <h3>Combat log · player, allies and enemies</h3><div className="combat-history">{c.log.slice().reverse().map((l,i)=><article key={i}><p>{l.text}</p>{l.check&&<CheckDisplay result={l.check}/>} {l.damageFace!==undefined&&<p className="muted">Damage D6: {l.damageFace} · applied {l.damage}</p>}{l.healFace!==undefined&&<p className="muted">Healing D8: {l.healFace}</p>}</article>)}</div>
 </section>
}
function createLab(kit:string,face:string){let s=newSession('Combat tester','heartlander',DEFAULT_BACKGROUND);s={...s,scene:'courtyard'};if(kit!=='Unarmed'){let v=equip(addItem(s.inventory,kit,s.character.traits),kit);if(kit==='Hunting bow')v=addItem(v,'Arrow bundle',s.character.traits);s={...s,inventory:v}}return startEncounter(s,face==='random'?undefined:side=>Math.min(side,Number(face)))}
export function CombatLab(){
 const [kit,setKit]=useState('Iron sword'),[face,setFace]=useState('20'),[s,setS]=useState(()=>createLab('Iron sword','20')),[revision,setRevision]=useState(0)
 const reset=(k=kit,f=face)=>{setS(createLab(k,f));setRevision(n=>n+1)}
 return <section id="combat-lab" className="tactical-lab" aria-label="Combat laboratory"><h2>Combat laboratory</h2><p>Independent encounter, fixed or random dice, test gear and spell actions.</p><div className="tactical-controls"><label>Test weapon<select value={kit} onChange={e=>{setKit(e.target.value);reset(e.target.value)}}>{['Unarmed','Iron sword','Iron greatsword','Hunting bow'].map(k=><option key={k}>{k}</option>)}</select></label><label>Combat dice<select value={face} onChange={e=>setFace(e.target.value)}><option value="20">Maximum faces</option><option value="10">Middle faces</option><option value="1">Minimum faces</option><option value="random">Random</option></select></label><button onClick={()=>reset()}>Reset combat</button></div>{s.combat?<CombatPanel key={revision} session={s} onAction={a=>setS(playCombat(s,a,face==='random'?undefined:side=>Math.min(side,Number(face))))} onFinish={()=>setS(finishEncounter(s))}/>:<p>Encounter finished. Reset to test again.</p>}</section>
}
