import {useEffect,useRef,useState} from 'react'
import * as THREE from 'three'
import {active,cellName,key,reachable,same,tileAt,TERRAIN,type Point,type TacticalState} from './board'
const HEIGHT=.26
const colors={player:0xd4c49b,ally:0x849bb0,enemy:0xa75f55}
const mat=(color:number)=>new THREE.MeshStandardMaterial({color,roughness:.85})
function box(x:number,y:number,z:number,w:number,h:number,d:number,color:number){
 const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color));m.position.set(x,y,z);return m
}
function cylinder(rt:number,rb:number,h:number,color:number,y:number,n=12){
 const mesh=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,n),mat(color));mesh.position.y=y;return mesh
}
function miniature(faction:keyof typeof colors,selected:boolean){
 const group=new THREE.Group(),color=colors[faction]
 group.add(cylinder(.36,.40,.09,0x282b26,.045),cylinder(.34,.34,.035,color,.105),cylinder(.18,.24,.45,color,.38,8),cylinder(.19,.15,.13,0x363a35,.64,8))
 const head=new THREE.Mesh(new THREE.SphereGeometry(.14,10,8),mat(color));head.position.y=.79;group.add(head)
 group.add(box(-.15,.16,0,.12,.17,.13,0x343831),box(.15,.16,0,.12,.17,.13,0x343831))
 const shield=box(-.25,.43,.13,.12,.33,.31,0x5d6256);shield.rotation.z=-.15;group.add(shield)
 const sword=box(.25,.53,.04,.065,.52,.065,0xb4b6ae);sword.rotation.z=-.20;group.add(sword)
 if(selected){const ring=new THREE.Mesh(new THREE.TorusGeometry(.43,.035,8,32),mat(0xe4c68a));ring.rotation.x=Math.PI/2;ring.position.y=.03;group.add(ring)}
 return group
}
interface Props {state:TacticalState;selected:Point;onSelect:(p:Point)=>void;rotation:number;zoom:number}
export function BoardView({state,selected,onSelect,rotation,zoom}:Props){
 const host=useRef<HTMLDivElement>(null)
 const callback=useRef(onSelect);callback.current=onSelect
 const [fallback,setFallback]=useState(false)
 const rendererRef=useRef<THREE.WebGLRenderer|null>(null)
 useEffect(()=>{
  if(!host.current)return
  let renderer:THREE.WebGLRenderer
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false})}catch{setFallback(true);return}
  rendererRef.current=renderer
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));renderer.setClearColor(0x171b18);renderer.outputColorSpace=THREE.SRGBColorSpace
  host.current.appendChild(renderer.domElement)
  return ()=>{rendererRef.current=null;renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove()}
 },[])
 useEffect(()=>{
  if(!host.current||fallback)return
  const el=host.current
  const renderer=rendererRef.current
  if(!renderer)return
  const scene=new THREE.Scene(),b=state.board
  const camera=new THREE.OrthographicCamera()
  const ctr=new THREE.Vector3((b.width-1)/2,0,(b.height-1)/2)
  const theta=Math.PI/4+rotation*Math.PI/2
  camera.position.set(ctr.x+Math.sin(theta)*14,15,ctr.z+Math.cos(theta)*14);camera.lookAt(ctr);camera.zoom=zoom
  scene.add(new THREE.HemisphereLight(0xf1e9d4,0x49524b,2.7))
  const sun=new THREE.DirectionalLight(0xffe3bc,2.0);sun.position.set(-6,12,5);scene.add(sun)
  scene.add(box(ctr.x,-.30,ctr.z,b.width+.24,.5,b.height+.24,0x343830))
  const targets:THREE.Mesh[]=[],paths=reachable(state),path=paths.get(key(selected))
  const preview=new Set(path?.points.slice(1).map(key)??[])
  for(let y=0;y<b.height;y++)for(let x=0;x<b.width;x++){
   const p={x,y},t=tileAt(b,p),top=t.height*HEIGHT,terrain=TERRAIN[t.terrain]
   const tile=box(x,(top-.14)/2,y,.965,.14+top,.965,terrain.color);tile.userData.point=p;scene.add(tile);targets.push(tile)
   if(paths.has(key(p))&&!same(p,active(state).position)){
    const overlay=new THREE.Mesh(new THREE.PlaneGeometry(.94,.94),new THREE.MeshBasicMaterial({color:preview.has(key(p))?0xeece8e:0x88baa2,transparent:true,opacity:preview.has(key(p))?.55:.24,depthWrite:false}))
    overlay.rotation.x=-Math.PI/2;overlay.position.set(x,top+.006,y);scene.add(overlay)
   }
   if(t.terrain==='wall'){
    const wall=box(x,top+.55,y,.87,1.1,.87,0x77766a);wall.userData.point=p;scene.add(wall);targets.push(wall)
    scene.add(box(x,top+1.11,y,.96,.10,.96,0xa19e8b));scene.add(box(x,top+.54,y,.89,.035,.89,0x4e5149))
   }else if(t.terrain==='crate'){
    const crate=box(x,top+.31,y,.68,.62,.68,0x8b6847);crate.userData.point=p;scene.add(crate);targets.push(crate)
    scene.add(box(x,top+.49,y,.72,.08,.72,0xb29161),box(x,top+.12,y,.72,.08,.72,0xb29161))
   }else if(t.terrain==='rubble'){
    for(let i=0;i<3;i++){const rock=box(x-.24+i*.23,top+.08,y+(i%2?.16:-.17),.24,.16+.04*i,.23,0xa49c88);rock.rotation.y=i*.65;scene.add(rock)}
   }
   if(same(p,selected)){
    const border=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(.98,.04,.98)),new THREE.LineBasicMaterial({color:0xffdc92}));border.position.set(x,top+.045,y);scene.add(border)
   }
  }
  for(const u of state.units){const fig=miniature(u.faction,u.id===state.activeId);fig.position.set(u.position.x,tileAt(b,u.position).height*HEIGHT,u.position.y);scene.add(fig);fig.traverse(o=>{if(o instanceof THREE.Mesh){o.userData.point=u.position;targets.push(o)}})}
  const resize=()=>{const w=Math.max(1,el.clientWidth),h=Math.max(1,el.clientHeight),ratio=w/h;const half=Math.max(5.3,(b.width+b.height)*.42/ratio);camera.left=-half*ratio;camera.right=half*ratio;camera.top=half;camera.bottom=-half;camera.near=.1;camera.far=100;camera.updateProjectionMatrix();renderer.setSize(w,h);renderer.render(scene,camera)}
  const observer=new ResizeObserver(resize);observer.observe(el);resize()
  const ray=new THREE.Raycaster()
  const click=(e:PointerEvent)=>{const rect=renderer.domElement.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera);const hit=ray.intersectObjects(targets,false)[0];if(hit)callback.current(hit.object.userData.point as Point)}
  renderer.domElement.addEventListener('pointerdown',click)
  return ()=>{observer.disconnect();renderer.domElement.removeEventListener('pointerdown',click);scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.LineSegments){o.geometry.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose()}});}
 },[state,selected,rotation,zoom,fallback])
 const paths=reachable(state)
 return fallback?<div className="board-fallback" style={{gridTemplateColumns:'repeat('+state.board.width+',1fr)'}}>{state.board.tiles.map((t,i)=>{const p={x:i%state.board.width,y:Math.floor(i/state.board.width)},u=state.units.find(u=>same(u.position,p));return <button key={i} aria-label={cellName(p)+' '+TERRAIN[t.terrain].label} aria-pressed={same(p,selected)} className={paths.has(key(p))?'reachable':''} style={{backgroundColor:'#'+TERRAIN[t.terrain].color.toString(16).padStart(6,'0')}} onClick={()=>onSelect(p)}>{u?u.faction==='player'?'●':u.faction==='ally'?'◆':'▲':cellName(p)}</button>})}</div>:<div className="tactical-canvas" ref={host} role="img" aria-label="Isometric tactical board; select a tile with the coordinate control or click the board."/>
}
