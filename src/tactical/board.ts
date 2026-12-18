import {traitPercent,type TraitId} from '../engine/traits'
export type Point={x:number;y:number}
export type Terrain='stone'|'grass'|'mud'|'rubble'|'wall'|'crate'|'water'|'step'
export interface Tile {terrain:Terrain;height:number}
export const TERRAIN:Record<Terrain,{label:string;cost:number;blocked:boolean;occludes:boolean;cover:boolean;color:number}>={
 stone:{label:'Flagstone',cost:1,blocked:false,occludes:false,cover:false,color:0x777c70},
 grass:{label:'Grass',cost:1,blocked:false,occludes:false,cover:false,color:0x616e4d},
 mud:{label:'Mud',cost:2,blocked:false,occludes:false,cover:false,color:0x78644d},
 rubble:{label:'Rubble',cost:2,blocked:false,occludes:false,cover:false,color:0x928470},
 wall:{label:'Stone wall',cost:1,blocked:true,occludes:true,cover:true,color:0x88877b},
 crate:{label:'Crate',cost:1,blocked:true,occludes:false,cover:true,color:0x9f7850},
 water:{label:'Deep water',cost:1,blocked:true,occludes:false,cover:false,color:0x506e79},
 step:{label:'Raised stone',cost:1,blocked:false,occludes:false,cover:false,color:0x85867a},
}
export type Faction='player'|'ally'|'enemy'
export interface Unit {id:string;name:string;faction:Faction;position:Point}
export interface Board {id:string;name:string;width:number;height:number;tiles:readonly Tile[];units:readonly Unit[]}
export interface TacticalState {board:Board;units:readonly Unit[];activeId:string;remaining:number;maximum:number;round:number}
export interface Path {cost:number;points:readonly Point[]}
const symbols:Record<string,Terrain>={'.':'stone',g:'grass',m:'mud',r:'rubble','#':'wall',c:'crate',w:'water','^':'step'}
const unit=(id:string,name:string,faction:Faction,x:number,y:number):Unit=>({id,name,faction,position:{x,y}})
function define(id:string,name:string,rows:string[],units:Unit[]):Board{
 const width=rows[0].length
 if(rows.some(r=>r.length!==width||[...r].some(c=>!symbols[c])))throw Error('Invalid board.')
 const board={id,name,width,height:rows.length,tiles:rows.flatMap(r=>[...r].map(c=>({terrain:symbols[c],height:c==='^'?1:0}))),units}
 if(units.some(u=>!inside(board,u.position)||TERRAIN[tileAt(board,u.position).terrain].blocked)||new Set(units.map(u=>key(u.position))).size!==units.length)throw Error('Invalid deployment.')
 return board
}
export const BOARDS=[
 define('yard','Garrison training yard',[
  '..........','..#...c...','..#.......','..#..rr...','.....rr...','..c.....^.','.......^^.','..........'
 ],[unit('player','Traveler','player',1,6),unit('ally','Guard','ally',2,6),unit('enemy','Rival','enemy',7,1),unit('enemy2','Sentinel','enemy',8,4)]),
 define('ruin','Collapsed passage',[
  '##########','#..r..#..#','#..#..#..#','#..#.....#','#..###...#','#....r...#','#c..^^...#','##########'
 ],[unit('player','Traveler','player',1,5),unit('ally','Scout','ally',2,5),unit('enemy','Rival','enemy',8,1),unit('enemy2','Sentinel','enemy',8,5)]),
 define('wood','River clearing',[
  'gggggggggg','ggwggmgggg','ggwggg#ggg','ggwggg#ggg','ggggmg#ggg','ggggmgcggg','gggggggggg','gggggggggg'
 ],[unit('player','Traveler','player',1,6),unit('ally','Scout','ally',2,6),unit('enemy','Rival','enemy',8,1),unit('enemy2','Sentinel','enemy',8,4)])
,
 define('sanctum','Pressure chamber',[
  '##########','#........#','#..c..c..#','#..^^^...#','#..^^^...#','#..r..r..#','#........#','##########'
 ],[unit('player','Traveler','player',1,6),unit('enemy','Bronze sentinel','enemy',5,3),unit('enemy2','Relay automaton','enemy',7,2)])
] as const
export function key(p:Point){return p.x+','+p.y}
export const same=(a:Point,b:Point)=>a.x===b.x&&a.y===b.y
export function inside(b:Board,p:Point){return Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<b.width&&p.y<b.height}
export function tileAt(b:Board,p:Point):Tile{if(!inside(b,p))throw Error('Outside board.');return b.tiles[p.y*b.width+p.x]}
export const cellName=(p:Point)=>String.fromCharCode(65+p.x)+(p.y+1)
export function neighbors(b:Board,p:Point):Point[]{return [{x:p.x+1,y:p.y},{x:p.x,y:p.y+1},{x:p.x-1,y:p.y},{x:p.x,y:p.y-1}].filter(n=>inside(b,n))}
export function createTactical(board=BOARDS[0],traits:readonly TraitId[]=[]):TacticalState{
 const maximum=Math.floor(5*traitPercent(traits,'movement')/100)
 return {board,units:board.units.map(u=>({...u,position:{...u.position}})),activeId:'player',remaining:maximum,maximum,round:1}
}
export function active(s:TacticalState){return s.units.find(u=>u.id===s.activeId)!}
export function stepCost(s:TacticalState,from:Point,to:Point):number{
 if(!inside(s.board,from)||!inside(s.board,to)||Math.abs(from.x-to.x)+Math.abs(from.y-to.y)!==1)return Infinity
 const tile=tileAt(s.board,to),rise=tile.height-tileAt(s.board,from).height
 if(TERRAIN[tile.terrain].blocked||Math.abs(rise)>1||s.units.some(u=>u.id!==s.activeId&&same(u.position,to)))return Infinity
 return TERRAIN[tile.terrain].cost+Math.max(0,rise)
}
// Dijkstra with deterministic neighbor/tie order. Cost is shared by preview and transition.
export function reachable(s:TacticalState,budget=s.remaining):Map<string,Path>{
 const origin=active(s).position,result=new Map<string,Path>([[key(origin),{cost:0,points:[origin]}]])
 const queue=[origin],settled=new Set<string>()
 while(queue.length){
  queue.sort((a,b)=>result.get(key(a))!.cost-result.get(key(b))!.cost)
  const from=queue.shift()!,id=key(from)
  if(settled.has(id))continue
  settled.add(id)
  const path=result.get(id)!
  for(const to of neighbors(s.board,from)){
   const cost=path.cost+stepCost(s,from,to),k=key(to)
   if(cost>budget||!Number.isFinite(cost)||(result.get(k)?.cost??Infinity)<=cost)continue
   result.set(k,{cost,points:[...path.points,to]});queue.push(to)
  }
 }
 return result
}
export function move(s:TacticalState,to:Point):TacticalState{
 const path=reachable(s).get(key(to))
 if(!path||path.cost===0)throw Error('Destination is not reachable.')
 return {...s,remaining:s.remaining-path.cost,units:s.units.map(u=>u.id===s.activeId?{...u,position:{...to}}:u)}
}
export function nextRound(s:TacticalState):TacticalState{return {...s,round:s.round+1,remaining:s.maximum}}
// Supercover: corner-touching walls count, so two diagonal wall corners cannot be shot through.
export function sightCells(from:Point,to:Point):Point[]{
 const result:Point[]=[from],dx=to.x-from.x,dy=to.y-from.y,nx=Math.abs(dx),ny=Math.abs(dy),sx=Math.sign(dx),sy=Math.sign(dy)
 let x=from.x,y=from.y,ix=0,iy=0
 while(ix<nx||iy<ny){
  const d=(1+2*ix)*ny-(1+2*iy)*nx
  if(d===0){result.push({x:x+sx,y},{x,y:y+sy});x+=sx;y+=sy;ix++;iy++}else if(d<0){x+=sx;ix++}else{y+=sy;iy++}
  result.push({x,y})
 }
 return result
}
export function lineOfSight(b:Board,from:Point,to:Point){
 if(!inside(b,from)||!inside(b,to))return false
 return sightCells(from,to).slice(1,-1).every(p=>!TERRAIN[tileAt(b,p).terrain].occludes)
}
export function targetCover(b:Board,from:Point,to:Point):boolean{
 if(!inside(b,from)||!inside(b,to)||same(from,to))return false
 return neighbors(b,to).some(p=>Math.abs(p.x-from.x)+Math.abs(p.y-from.y)<Math.abs(to.x-from.x)+Math.abs(to.y-from.y)&&TERRAIN[tileAt(b,p).terrain].cover)
}
