import {useState} from 'react'
import {BoardView} from '../tactical/BoardView'
import {BOARDS,TERRAIN,active,cellName,createTactical,key,lineOfSight,move,nextRound,reachable,same,targetCover,tileAt,type Point} from '../tactical/board'
export function TacticalLab(){
 const [acrobat,setAcrobat]=useState(false)
 const [state,setState]=useState(()=>createTactical())
 const [selected,setSelected]=useState<Point>(active(state).position)
 const [rotation,setRotation]=useState(0),[zoom,setZoom]=useState(1)
 const [notice,setNotice]=useState('')
 const b=state.board,u=active(state),tile=tileAt(b,selected),path=reachable(state).get(key(selected)),occupant=state.units.find(x=>same(x.position,selected))
 const reset=(id=b.id,trait=acrobat)=>{const next=createTactical(BOARDS.find(x=>x.id===id)??BOARDS[0],trait?['acrobat']:[]);setState(next);setSelected(active(next).position);setNotice('')}
 const select=(p:Point)=>{setSelected(p);setNotice('')}
 const commit=()=>{if(!path||!path.cost)return;const next=move(state,selected);setState(next);setNotice('Moved to '+cellName(selected)+' · '+path.cost+' movement spent.')}
 return <section id="tactical-lab" className="tactical-lab" aria-label="Tactical laboratory">
  <div className="tactical-heading"><div><h2>Tactical laboratory</h2><p className="muted">Movement and sight sandbox · use the combat lab for live encounters.</p></div><button onClick={()=>reset()}>Reset tactical board</button></div>
  <div className="tactical-controls"><label>Battlefield<select value={b.id} onChange={e=>reset(e.target.value)}>{BOARDS.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label><label className="check-label"><input type="checkbox" checked={acrobat} onChange={e=>{setAcrobat(e.target.checked);reset(b.id,e.target.checked)}}/> Acrobat movement</label><div className="camera-controls" aria-label="Camera"><button aria-label="Rotate camera left" onClick={()=>setRotation((rotation+3)%4)}>↶</button><button aria-label="Rotate camera right" onClick={()=>setRotation((rotation+1)%4)}>↷</button><button aria-label="Zoom out" disabled={zoom<=.8} onClick={()=>setZoom(Math.max(.8,zoom-.2))}>−</button><button aria-label="Zoom in" disabled={zoom>=1.6} onClick={()=>setZoom(Math.min(1.6,zoom+.2))}>+</button><button onClick={()=>{setRotation(0);setZoom(1)}}>Reset view</button></div></div>
  <div className="tactical-layout"><div className="tactical-viewport"><BoardView state={state} selected={selected} onSelect={select} rotation={rotation} zoom={zoom}/><div className="tactical-legend"><span><i className="legend-player"/>Traveler</span><span><i className="legend-ally"/>Ally</span><span><i className="legend-enemy"/>Opponent</span><span><i className="legend-move"/>Reachable</span><span><i className="legend-path"/>Route</span></div></div><aside className="tactical-inspector">
   <p className="eyebrow">Round {state.round}</p><h3>{u.name}</h3><p className="tactical-move" aria-live="polite">{state.remaining} / {state.maximum} movement</p><progress value={state.remaining} max={state.maximum} aria-label="Movement remaining"/><p>Position: {cellName(u.position)}</p>
   <label>Target tile<select value={key(selected)} onChange={e=>{const [x,y]=e.target.value.split(',').map(Number);select({x,y})}}>{b.tiles.map((t,i)=>{const p={x:i%b.width,y:Math.floor(i/b.width)};return <option key={i} value={key(p)}>{cellName(p)} · {TERRAIN[t.terrain].label}{state.units.find(u=>same(u.position,p))?' · occupied':''}</option>})}</select></label>
   <div className="tile-inspector"><strong>{cellName(selected)} · {TERRAIN[tile.terrain].label}</strong><p>{occupant?occupant.name:TERRAIN[tile.terrain].blocked?'Blocked terrain':path?path.cost+' movement cost':'Outside movement range'}</p><p>Elevation: {tile.height} · Sight: {lineOfSight(b,u.position,selected)?'Clear':'Blocked'}</p>{targetCover(b,u.position,selected)&&<p>Directional cover</p>}</div>
   <button className="primary" disabled={!path||path.cost===0} onClick={commit}>Move to {cellName(selected)}</button><button onClick={()=>{setState(nextRound(state));setNotice('New round. Movement restored.')}}>Next movement round</button><p role="status">{notice}</p>
   <p className="muted">Click a tile to preview. Confirm movement to spend points. Walls, water and occupied cells block movement; rubble and climbing cost extra.</p>
  </aside></div>
 </section>
}
