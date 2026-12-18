import {useState} from 'react'
import {BoardView} from '../tactical/BoardView'
import {combatBoard,combatBlocked,current,attackPreview,type CombatAction,type Battle} from '../tactical/combat'
import {cellName,key,reachable,same,tileAt,TERRAIN,type Point} from '../tactical/board'
import {ITEMS} from '../engine/inventory'
import {CheckDisplay} from './DiceLab'
import {newSession,startEncounter,playCombat,finishEncounter,type Session} from '../engine/session'
import {DEFAULT_BACKGROUND} from '../engine/background'
import {addItem,equip} from '../engine/inventory'
import {archivePreset} from './ArchiveLab'
export function CombatPanel({session,onAction,onFinish}:{session:Session;onAction:(a:CombatAction)=>void;onFinish:()=>void}){
 const c=session.combat!,b:Battle={combat:c,character:session.character,inventory:session.inventory},board=combatBoard(c,session.character),p=c.fighters.find(u=>u.id==='player')!
 const [selected,setSelected]=useState<Point>(p.position),[rotation,setRotation]=useState(0),[zoom,setZoom]=useState(1),[error,setError]=useState('')
 const target=c.fighters.find(u=>u.hp>0&&same(u.position,selected))
 const run=(a:CombatAction)=>{try{onAction(a);setError('')}catch(e){setError((e as Error).message)}}
 const btn=(a:CombatAction,label:string)=>{const disabled=combatBlocked(b,a);return <button key={label} title={disabled} disabled={!!disabled} onClick={()=>run(a)}>{label}</button>}
 const active=c.status==='active'
 const tile=tileAt(board.board,selected),path=reachable(board).get(key(selected))
 const attackCard=(kind:'attack'|'bolt',label:string)=>{
  const action={kind,target:target?.id??''},v=attackPreview(b,action,session.minute)
  return <div className="attack-card"><button disabled={!!v.blocked} title={v.blocked} onClick={()=>run(action)}><span>{label}</span>{v.check&&!v.blocked&&<strong>{Math.round(v.check.hit*100)}%</strong>}</button>
    <small>{v.cost} {v.resource} · range {v.range}</small>
    {v.check&&<div className="attack-stats"><span>{v.distance} tiles · {v.check.sight?'Clear sight':'Blocked sight'}</span><span>D20 {v.check.bonus>=0?'+':'−'} {Math.abs(v.check.bonus)} vs DC {v.check.request.dc}{v.check.cover?' · cover':''}{v.check.brace?' · brace':''}</span><span>Hit {Math.round(v.check.hit*100)}% · critical {Math.round(v.check.critical*100)}%</span><span>Damage {v.check.damageMin}–{v.check.damageMax} · critical up to {v.check.criticalMax}</span><details><summary>Roll modifiers</summary>{v.check.request.modifiers.map((m,i)=><div key={i}>{m.label}: {m.value>=0?'+':''}{m.value}</div>)}</details></div>}
    {v.blocked&&<small className="combat-blocked">{target?.faction==='enemy'?v.blocked:'Select an opponent on the board or initiative row.'}</small>}
  </div>
 }

 return <section className="combat-panel" aria-label="Combat encounter">
 <div className="tactical-heading"><div><h2>{active?(c.boardId==='sanctum'?'Bronze sentinel':c.boardId==='ruin'?'Archive skirmish':'Raider skirmish'):c.status==='won'?'Victory':c.status==='lost'?'Defeat':'Withdrawn'}</h2><p>Round {c.round} · {active?current(c).name+' — active turn':c.status}</p></div><div className="camera-controls"><button aria-label="Rotate combat camera" onClick={()=>setRotation((rotation+1)%4)}>↷</button><button aria-label="Zoom combat out" onClick={()=>setZoom(Math.max(.8,zoom-.2))}>−</button><button aria-label="Zoom combat in" onClick={()=>setZoom(Math.min(1.6,zoom+.2))}>+</button></div></div>
 <div className="combat-order">{c.initiative.map(i=>{const u=c.fighters.find(u=>u.id===i.id)!;return <button type="button" aria-label={"Select "+u.name} aria-pressed={same(u.position,selected)&&u.hp>0} disabled={u.hp===0} onClick={()=>setSelected(u.position)} key={i.id} className={(u.hp===0?'fallen ': '')+(active&&i.id===current(c).id?'active ':'')+u.faction}><strong>{u.name}</strong><small>Initiative {i.face}{i.bonus?' + '+i.bonus:''} = {i.total}</small><progress aria-label={u.name+' health'} value={u.hp} max={u.maxHp}/><small>{u.hp}/{u.maxHp} HP</small></button>})}</div>
 <div className="tactical-layout"><div className="tactical-viewport"><BoardView state={board} selected={selected} onSelect={setSelected} rotation={rotation} zoom={zoom}/><div className="tactical-legend"><span><i className="legend-player"/>You</span><span><i className="legend-ally"/>Ally</span><span><i className="legend-enemy"/>Opponent</span><span><i className="legend-move"/>Reachable</span></div></div><aside className="tactical-inspector">
 <h3>{p.name}</h3><div className="combat-resources">{(['health','stamina','magicka'] as const).map(id=>{const r=session.character.resources[id];return <div key={id} className={id}><label>{id}<span>{r.current}/{r.max}</span></label><progress aria-label={p.name+' '+id+' resource'} value={r.current} max={r.max}/></div>})}</div><div className="combat-turn-resources"><span>{p.armor} armor</span><span>{c.remaining}/{board.maximum} movement</span><strong className={c.acted?'spent':''}>{c.acted?'Action spent':'Action ready'}</strong></div>
 {active&&<><label>Combat target<select value={key(selected)} onChange={e=>{const [x,y]=e.target.value.split(',').map(Number);setSelected({x,y})}}>{board.board.tiles.map((_,i)=>{const pos={x:i%board.board.width,y:Math.floor(i/board.board.width)},u=c.fighters.find(u=>u.hp>0&&same(u.position,pos));return <option key={i} value={key(pos)}>{cellName(pos)}{u?' · '+u.name:''}</option>})}</select></label><div className="tile-inspector"><strong>{target?.name??cellName(selected)} · {TERRAIN[tile.terrain].label}</strong><p>{target?target.hp+'/'+target.maxHp+' HP · '+target.armor+' armor':path?path.cost+' movement cost':TERRAIN[tile.terrain].blocked?'Blocked terrain':'Outside movement range'}</p></div>
 {btn({kind:'move',to:selected},'Move to '+cellName(selected))}
 {attackCard('attack','Attack · '+(session.inventory.equipment.main??'Unarmed'))}
 {attackCard('bolt','Arcane bolt')}
 {btn({kind:'heal'},'Healing · 15 MP')}{btn({kind:'guard'},'Brace · 5 stamina')}
 {Object.keys(session.inventory.items).filter(id=>ITEMS[id].heal).map(id=>btn({kind:'item',item:id},'Use '+id))}
 {btn({kind:'retreat'},c.boardId==='sanctum'?'Withdraw at entrance B7':c.boardId==='ruin'?'Withdraw at entrance B6':'Withdraw at south edge')}<button className="primary end-turn" onClick={()=>run({kind:'end'})}>End turn</button></>}
 {c.status==='won'&&<><h3>Recovered equipment</h3>{Object.entries(c.loot).map(([id,n])=><div key={id}><p>{id} ×{n}</p>{btn({kind:'loot',item:id},'Take '+id)}</div>)}<button className="primary" onClick={onFinish}>{c.boardId==='sanctum'?'Return to regulating chamber':c.boardId==='ruin'?'Return to archive hall':'Return to courtyard'}{Object.keys(c.loot).length?' (leave remaining loot)':''}</button></>}
 {c.status==='retreated'&&<button className="primary" onClick={onFinish}>{c.boardId==='sanctum'?'Return to regulating chamber':c.boardId==='ruin'?'Return to archive hall':'Return to courtyard'}</button>}{c.status==='lost'&&<p>Your journey has ended. Start a new journey from the menu.</p>}{error&&<p role="alert">{error}</p>}
 </aside></div>
 <h3>Combat log · player, allies and enemies</h3><div className="combat-history">{c.log.slice().reverse().map((l,i)=><article key={i}><p>{l.text}</p>{l.check&&<CheckDisplay result={l.check}/>} {l.damageFace!==undefined&&<p className="muted">Damage D6: {l.damageFace} · applied {l.damage}</p>}{l.healFace!==undefined&&<p className="muted">Healing D8: {l.healFace}</p>}</article>)}</div>
 </section>
}
function createLab(kit:string,face:string,scenario:string){let s=scenario==='yard'?{...newSession('Combat tester','heartlander',DEFAULT_BACKGROUND),scene:'courtyard' as const}:archivePreset(scenario==='ruin'?'guard':'warden');if(kit==='Unarmed'&&s.inventory.equipment.main)s={...s,inventory:equip(s.inventory,s.inventory.equipment.main)};if(kit!=='Unarmed'){let v=s.inventory.items[kit]?s.inventory:addItem(s.inventory,kit,s.character.traits);if(v.equipment.main!==kit)v=equip(v,kit);if(kit==='Hunting bow')v=addItem(v,'Arrow bundle',s.character.traits);s={...s,inventory:v}}return startEncounter(s,face==='random'?undefined:side=>Math.min(side,Number(face)))}
export function CombatLab(){
 const [kit,setKit]=useState('Iron sword'),[face,setFace]=useState('20'),[scenario,setScenario]=useState('yard'),[s,setS]=useState(()=>createLab('Iron sword','20','yard')),[revision,setRevision]=useState(0)
 const reset=(k=kit,f=face,sc=scenario)=>{setS(createLab(k,f,sc));setRevision(n=>n+1)}
 return <section id="combat-lab" className="tactical-lab" aria-label="Combat laboratory"><h2>Combat laboratory</h2><p>Independent encounter, fixed or random dice, test gear and spell actions.</p><div className="tactical-controls"><label>Encounter<select value={scenario} onChange={e=>{setScenario(e.target.value);reset(kit,face,e.target.value)}}><option value="yard">Garrison skirmish</option><option value="ruin">Archive skirmish</option><option value="sanctum">Bronze sentinel</option></select></label><label>Test weapon<select value={kit} onChange={e=>{setKit(e.target.value);reset(e.target.value)}}>{['Unarmed','Iron sword','Iron greatsword','Hunting bow'].map(k=><option key={k}>{k}</option>)}</select></label><label>Combat dice<select value={face} onChange={e=>setFace(e.target.value)}><option value="20">Maximum faces</option><option value="10">Middle faces</option><option value="1">Minimum faces</option><option value="random">Random</option></select></label><button onClick={()=>reset()}>Reset combat</button></div>{s.combat?<CombatPanel key={revision} session={s} onAction={a=>setS(playCombat(s,a,face==='random'?undefined:side=>Math.min(side,Number(face))))} onFinish={()=>setS(finishEncounter(s))}/>:<p>Encounter finished. Reset to test again.</p>}</section>
}
