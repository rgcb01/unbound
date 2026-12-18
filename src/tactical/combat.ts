import {BOARDS,reachable,move as moveBoard,lineOfSight,targetCover,inside,tileAt,TERRAIN,key,neighbors,type TacticalState,type Unit,type Point} from './board'
import {performCheck,rollDice,isCheckResult,randomFace,probabilities,modifierTotal,type CheckResult,type RandomSource} from '../engine/dice'
import {adjustResources,gainSkillXp,experienceForOutcome,withSkillModifier,skillModifier,type Character,type SkillId} from '../engine/character'
import {resolveDamage,contextualCheck} from '../engine/ancestry'
import {backgroundCheck} from '../engine/background'
import {traitCheck,traitPercent,adjustedCosts,timeContext} from '../engine/traits'
import {religiousCheck} from '../engine/religion'
import {signCheck} from '../engine/constellation'
import {ITEMS,removeItem,useItem,addItem,type Inventory,type Stock} from '../engine/inventory'
export interface Fighter extends Unit {hp:number;maxHp:number;armor:number;guard:boolean}
export interface Initiative {id:string;face:number;bonus:number;total:number}
export interface CombatLog {text:string;check?:CheckResult;damageFace?:number;damage?:number;healFace?:number}
export type CombatStatus='active'|'won'|'lost'|'retreated'
export interface Combat {boardId:string;fighters:readonly Fighter[];initiative:readonly Initiative[];turn:number;round:number;remaining:number;acted:boolean;status:CombatStatus;log:readonly CombatLog[];loot:Stock}
export interface Battle {combat:Combat;character:Character;inventory:Inventory}
export type CombatAction={kind:'move';to:Point}|{kind:'attack'|'bolt';target:string}|{kind:'heal'|'guard'|'end'|'retreat'}|{kind:'item'|'loot';item:string}
const distance=(a:Point,b:Point)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y)
const player=(c:Combat)=>c.fighters.find(u=>u.id==='player')!
export const current=(c:Combat)=>c.fighters.find(u=>u.id===c.initiative[c.turn].id)!
const budget=(u:Fighter,c:Character)=>u.id==='player'?Math.floor(5*traitPercent(c.traits,'movement')/100):4
const living=(c:Combat)=>c.fighters.filter(u=>u.hp>0)
const hostile=(a:Fighter,b:Fighter)=>(a.faction==='enemy')!==(b.faction==='enemy')
export function combatBoard(c:Combat,character:Character):TacticalState{
 const b=BOARDS.find(x=>x.id===c.boardId)!
 const u=current(c)
 return {board:b,units:living(c),activeId:u.id,remaining:c.remaining,maximum:budget(u,character),round:c.round}
}
function armor(v:Inventory){return Object.values(v.equipment).reduce((n,id)=>n+(ITEMS[id!].armor??0),0)}
function weapon(v:Inventory){const id=v.equipment.main,item=id?ITEMS[id]:undefined;return {name:id??'Unarmed',damage:item?.damage??2,range:id==='Hunting bow'?6:1,skill:(id==='Hunting bow'?'archery':item?.twoHanded?'twoHanded':'oneHanded') as SkillId}}
function append(c:Combat,l:CombatLog):Combat{return {...c,log:[...c.log,l].slice(-150)}}
function replace(c:Combat,id:string,f:(u:Fighter)=>Fighter):Combat{return {...c,fighters:c.fighters.map(u=>u.id===id?f(u):u)}}
function sync(b:Battle):Battle{return {...b,combat:replace(b.combat,'player',u=>({...u,hp:b.character.resources.health.current,maxHp:b.character.resources.health.max,armor:armor(b.inventory)}))}}
function conclude(b:Battle):Battle{
 const c=b.combat
 if(player(c).hp<=0)return {...b,combat:append({...c,status:'lost'}, {text:'You fall. The encounter is lost.'})}
 if(!living(c).some(u=>u.faction==='enemy')){
  const loot:Record<string,number>={}
  for(const u of c.fighters.filter(u=>u.faction==='enemy'&&u.hp===0)){const id=c.boardId==='sanctum'?(u.id==='enemy'?'Bronze pressure core':'Relay crystal'):(u.id==='enemy'?'Iron dagger':'Wooden shield');loot[id]=(loot[id]??0)+1}
  return {...b,combat:append({...c,status:'won',loot},{text:'The opponents are defeated. Their equipment can be recovered.'})}
 }
 return b
}
export function createBattle(character:Character,inventory:Inventory,name:string,boardId='yard',source:RandomSource=randomFace,minute=480):Battle{
 if(character.resources.health.current<=0)throw Error('You cannot fight with zero health.')
 const b=BOARDS.find(x=>x.id===boardId);if(!b)throw Error('Unknown battlefield.')
 const fighters:Fighter[]=b.units.map(u=>({...u,name:u.id==='player'?name:boardId==='sanctum'?u.name:u.id==='ally'?(boardId==='ruin'?'Village scout':'Evacuation guard'):u.id==='enemy'?(boardId==='ruin'?'Archive scavenger':'Looting raider'):(boardId==='ruin'?'Archive lookout':'Raider lookout'),hp:u.id==='player'?character.resources.health.current:u.faction==='ally'?26:boardId==='sanctum'?(u.id==='enemy'?38:18):18,maxHp:u.id==='player'?character.resources.health.max:u.faction==='ally'?26:boardId==='sanctum'?(u.id==='enemy'?38:18):18,armor:u.id==='player'?armor(inventory):u.faction==='ally'?2:boardId==='sanctum'?(u.id==='enemy'?4:2):1,guard:false}))
 const initiative=fighters.map(u=>{const face=rollDice(20,1,[],source).faces[0],bonus=u.id==='player'?skillModifier(character.skills.sneak.rank):0;return {id:u.id,face,bonus,total:face+bonus}}).sort((a,b)=>b.total-a.total||a.id.localeCompare(b.id))
 const combat:Combat={boardId,fighters,initiative,turn:0,round:1,remaining:budget(fighters.find(u=>u.id===initiative[0].id)!,character),acted:false,status:'active',log:[{text:'Initiative rolled. The encounter begins.'}],loot:{}}
 return runNpcTurns({combat,character,inventory},source,minute)
}
function targetValid(b:Battle,target:string,range:number){
 const c=b.combat,a=current(c),t=c.fighters.find(u=>u.id===target)
 return !!t&&t.hp>0&&hostile(a,t)&&distance(a.position,t.position)<=range&&lineOfSight(combatBoard(c,b.character).board,a.position,t.position)
}
export function combatBlocked(b:Battle,a:CombatAction):string|undefined{
 const c=b.combat
 if(a.kind==='loot')return c.status!=='won'||!c.loot[a.item]?'No such loot.':undefined
 if(c.status!=='active'||current(c).id!=='player')return 'It is not your turn.'
 if(a.kind==='move')return (reachable(combatBoard(c,b.character)).get(key(a.to))?.cost??0)>0?undefined:'Unreachable destination.'
 if(a.kind==='end')return
 if(a.kind==='retreat')return (c.boardId==='sanctum'?player(c).position.x===1&&player(c).position.y===6:c.boardId==='ruin'?player(c).position.x===1&&player(c).position.y===5:player(c).position.y===combatBoard(c,b.character).board.height-1)?undefined:c.boardId==='sanctum'?'Reach the entrance at B7 to withdraw.':c.boardId==='ruin'?'Reach the entrance at B6 to withdraw.':'Reach the southern edge to withdraw.'
 if(c.acted)return 'Action already spent.'
 if(a.kind==='attack'){
  const w=weapon(b.inventory)
  if(!targetValid(b,a.target,w.range))return 'Target out of range or sight.'
  if(w.range>1&&!b.inventory.items['Arrow bundle']&&!b.inventory.items.Arrow)return 'No ammunition.'
  if(b.character.resources.stamina.current<-(adjustedCosts(b.character.traits,{stamina:-5}).stamina??0))return 'Not enough stamina.'
 }
 if(a.kind==='bolt'&&(!targetValid(b,a.target,5)||b.character.resources.magicka.current<15))return 'Target out of range or insufficient magicka.'
 if(a.kind==='heal'&&(b.character.resources.magicka.current<15||player(c).hp===player(c).maxHp))return 'Insufficient magicka or health is full.'
 if(a.kind==='guard'&&b.character.resources.stamina.current<-(adjustedCosts(b.character.traits,{stamina:-5}).stamina??0))return 'Not enough stamina.'
 if(a.kind==='item'&&(!b.inventory.items[a.item]||!ITEMS[a.item]?.heal||player(c).hp===player(c).maxHp))return 'Item unavailable or health is full.'
}
function moveFighter(b:Battle,to:Point):Battle{
 const c=b.combat,old=current(c),next=moveBoard(combatBoard(c,b.character),to)
 return {...b,combat:append(replace({...c,remaining:next.remaining},old.id,u=>({...u,position:to})),{text:old.name+' moves to '+String.fromCharCode(65+to.x)+(to.y+1)+'.'})}
}
// Pure attack preparation shared by preview and resolution. The returned celestial
// state is only committed by attack(), so hovering never spends a daily power.
function attackPlan(b:Battle,target:string,magic:boolean,minute:number){
 const {combat:c,character,inventory}=b
 const a=current(c),t=c.fighters.find(u=>u.id===target)!,isPlayer=a.id==='player',w=isPlayer?weapon(inventory):{name:'Blade',damage:a.faction==='ally'?6:c.boardId==='sanctum'&&a.id==='enemy'?8:4,range:1,skill:'oneHanded' as SkillId}
 const range=magic?5:w.range,skill=magic?'destruction':w.skill,board=combatBoard(c,character).board
 const cover=range>1&&targetCover(board,a.position,t.position),dc=10+(t.guard?2:0)+(cover?2:0)
 let request={skill:magic?'Arcane bolt':w.name,dc,mode:'normal' as const,modifiers:[{label:'Combat training',value:isPlayer?0:1}]}
 let celestial=character.celestial
 if(isPlayer){
  const ctx=magic?['arcane' as const]:[]
  const contexts=[...ctx,timeContext(minute),living(c).some(u=>u.faction==='ally')?'group' as const:'solo' as const]
  const modified=signCheck(character.celestial,religiousCheck(character.faith,traitCheck(character.traits,backgroundCheck(character.background,contextualCheck(character.heritage,withSkillModifier(character,skill,request),ctx),ctx),contexts),contexts),contexts,minute)
  request={...modified.request,mode:'normal',modifiers:[...modified.request.modifiers]};celestial=modified.celestial
 }
 return {a,t,isPlayer,w,range,skill,cover,request,celestial}
}
function attackDamage(b:Battle,base:number,face:number,critical:boolean,magic:boolean,t:Fighter,isPlayer:boolean){
 const raw=base+face+(critical?4:0)
 const scaled=isPlayer&&!magic?Math.round(raw*traitPercent(b.character.traits,'physicalDamage')/100):raw
 const damage=Math.max(1,scaled-(magic?0:t.armor)-(t.guard?2:0))
 return t.id==='player'?resolveDamage(b.character.heritage,magic?'arcane':'physical',damage).applied:damage
}
export function attackPreview(b:Battle,action:Extract<CombatAction,{kind:'attack'|'bolt'}>,minute=480){
 const {combat:c,character,inventory}=b,magic=action.kind==='bolt',a=player(c),t=c.fighters.find(u=>u.id===action.target)
 const range=magic?5:weapon(inventory).range,cost=magic?15:-(adjustedCosts(character.traits,{stamina:-5}).stamina??0)
 const base={range,cost,resource:magic?'magicka':'stamina',blocked:combatBlocked(b,action),distance:t?distance(a.position,t.position):null}
 if(!t||t.hp<=0||!hostile(a,t)||c.status!=='active'||current(c).id!=='player')return {...base,check:null}
 const p=attackPlan(b,t.id,magic,minute),odds=probabilities(p.request),damageBase=magic?6:p.w.damage
 return {...base,check:{request:p.request,bonus:modifierTotal(p.request.modifiers),hit:odds.success+odds['critical-success'],critical:odds['critical-success'],cover:p.cover,brace:t.guard,sight:lineOfSight(combatBoard(c,character).board,a.position,t.position),damageMin:attackDamage(b,damageBase,1,false,magic,t,true),damageMax:attackDamage(b,damageBase,6,false,magic,t,true),criticalMax:attackDamage(b,damageBase,6,true,magic,t,true)}}
}
function attack(b:Battle,target:string,magic:boolean,source:RandomSource,minute:number):Battle{
 let {combat:c,character,inventory}=b
 const range=magic?5:current(c).id==='player'?weapon(inventory).range:1
 if(!targetValid(b,target,range))throw Error('Invalid attack target.')
 const {a,t,isPlayer,w,skill,cover,request,celestial}=attackPlan(b,target,magic,minute)
 if(isPlayer){
  character={...character,celestial}
  character=adjustResources(character,magic?{magicka:-15}:adjustedCosts(character.traits,{stamina:-5}))
  if(!magic&&w.range>1){if(inventory.items.Arrow)inventory=removeItem(inventory,'Arrow');else{inventory=removeItem(inventory,'Arrow bundle');for(let i=0;i<4;i++)inventory=addItem(inventory,'Arrow',character.traits)}}
 }
 const check=performCheck(request,source)
 const hit=check.outcome==='success'||check.outcome==='critical-success'
 let damage=0,damageFace:number|undefined
 if(hit){damageFace=rollDice(6,1,[],source).faces[0];damage=attackDamage(b,magic?6:w.damage,damageFace,check.outcome==='critical-success',magic,t,isPlayer);if(t.id==='player')character=adjustResources(character,{health:-damage});c=replace(c,t.id,u=>({...u,hp:Math.max(0,u.hp-damage)}))}
 if(isPlayer)character=gainSkillXp(character,skill,experienceForOutcome(check.outcome))
 c=append({...c,acted:true},{text:a.name+' → '+t.name+' · '+(hit?damage+' damage':'miss')+(cover?' · cover':''),check,damageFace,damage})
 return conclude(sync({combat:c,character,inventory}))
}
function advance(b:Battle):Battle{
 let c=b.combat,turn=c.turn,round=c.round
 do{turn=(turn+1)%c.initiative.length;if(turn===0)round++}while(!c.fighters.find(u=>u.id===c.initiative[turn].id)?.hp)
 const u=c.fighters.find(u=>u.id===c.initiative[turn].id)!
 c=replace({...c,turn,round,acted:false,remaining:budget(u,b.character)},u.id,x=>({...x,guard:false}))
 return {...b,combat:c}
}
function npc(b:Battle,source:RandomSource,minute:number):Battle{
 const c=b.combat,a=current(c),targets=living(c).filter(u=>hostile(a,u)).sort((x,y)=>distance(a.position,x.position)-distance(a.position,y.position)||x.id.localeCompare(y.id))
 const adjacent=targets.find(t=>targetValid(b,t.id,1));if(adjacent)return attack(b,adjacent.id,false,source,minute)
 const board=combatBoard(c,b.character)
 // Choose shortest route to a passable adjacent cell, then spend only this turn's budget.
 const all=reachable(board,100),goals=targets.flatMap(t=>neighbors(board.board,t.position).map(p=>all.get(key(p))).filter(p=>p!==undefined)).sort((x,y)=>x!.cost-y!.cost)
 const goal=goals[0],allowed=reachable(board)
 if(goal){const dest=goal.points.slice().reverse().find(p=>(allowed.get(key(p))?.cost??0)>0);if(dest)b=moveFighter(b,dest)}
 const t=targets.find(t=>targetValid(b,t.id,1));if(t)b=attack(b,t.id,false,source,minute)
 return b
}
function runNpcTurns(b:Battle,source:RandomSource,minute:number):Battle{
 while(b.combat.status==='active'&&current(b.combat).id!=='player'){b=npc(b,source,minute);if(b.combat.status==='active')b=advance(b)}
 return b
}
export function battleAction(b:Battle,a:CombatAction,source:RandomSource=randomFace,minute=480):Battle{
 const blocked=combatBlocked(b,a);if(blocked)throw Error(blocked)
 if(a.kind==='move')return moveFighter(b,a.to)
 if(a.kind==='attack'||a.kind==='bolt')return attack(b,a.target,a.kind==='bolt',source,minute)
 if(a.kind==='end')return runNpcTurns(advance(b),source,minute)
 let {combat:c,character,inventory}=b
 if(a.kind==='retreat')return {...b,combat:append({...c,status:'retreated'},{text:'You withdraw to safety.'})}
 if(a.kind==='loot'){inventory=addItem(inventory,a.item,character.traits);const loot={...c.loot};if(--loot[a.item]===0)delete loot[a.item];return {...b,inventory,combat:append({...c,loot},{text:'Recovered '+a.item+'.'})}}
 if(a.kind==='guard'){character=adjustResources(character,adjustedCosts(character.traits,{stamina:-5}));c=append(replace(c,'player',u=>({...u,guard:true})),{text:'You brace until your next turn.'})}
 if(a.kind==='heal'){const face=rollDice(8,1,[],source).faces[0];character=gainSkillXp(adjustResources(character,{magicka:-15,health:6+face}),'restoration',15);c=append(c,{text:'You cast healing · '+(6+face)+' potential recovery.',healFace:face})}
 if(a.kind==='item'){const next=useItem(inventory,character,a.item);inventory=next.inventory;character=next.character;c=append(c,{text:'You use '+a.item+'.'})}
 return sync({combat:{...c,acted:true},character,inventory})
}
export function isCombat(x:unknown,character:Character,inventory:Inventory):x is Combat{
 try{
  const c=x as Combat,b=BOARDS.find(b=>b.id===c.boardId);if(!b||!['active','won','lost','retreated'].includes(c.status)||!Number.isSafeInteger(c.round)||c.round<1||!Number.isInteger(c.turn)||c.turn<0||c.turn>=b.units.length||typeof c.acted!=='boolean'||!Array.isArray(c.fighters)||c.fighters.length!==b.units.length||!Array.isArray(c.initiative)||c.initiative.length!==b.units.length)return false
  if(new Set(c.fighters.map(u=>u.id)).size!==b.units.length||new Set(c.initiative.map(i=>i.id)).size!==b.units.length||new Set(living(c).map(u=>key(u.position))).size!==living(c).length)return false
  if(!c.fighters.every(u=>b.units.some(p=>p.id===u.id&&p.faction===u.faction)&&typeof u.name==='string'&&inside(b,u.position)&&!TERRAIN[tileAt(b,u.position).terrain].blocked&&Number.isInteger(u.hp)&&u.hp>=0&&Number.isInteger(u.maxHp)&&u.maxHp>0&&u.hp<=u.maxHp&&Number.isInteger(u.armor)&&u.armor>=0&&typeof u.guard==='boolean'))return false
  if(!c.initiative.every((i,n)=>c.fighters.some(u=>u.id===i.id)&&Number.isInteger(i.face)&&i.face>=1&&i.face<=20&&Number.isInteger(i.bonus)&&i.total===i.face+i.bonus&&(n===0||c.initiative[n-1].total>=i.total)))return false
  if(player(c).hp!==character.resources.health.current||player(c).maxHp!==character.resources.health.max||player(c).armor!==armor(inventory)||!Number.isInteger(c.remaining)||c.remaining<0||c.remaining>budget(current(c),character))return false
  if(c.status==='active'&&(current(c).id!=='player'||player(c).hp<=0||!living(c).some(u=>u.faction==='enemy')))return false
  if(c.status==='won'&&living(c).some(u=>u.faction==='enemy')||c.status==='lost'&&player(c).hp!==0)return false
  if(!c.loot||Object.entries(c.loot).some(([id,n])=>!(c.boardId==='sanctum'?['Bronze pressure core','Relay crystal']:['Iron dagger','Wooden shield']).includes(id)||n!==1||c.status!=='won'))return false
  return Array.isArray(c.log)&&c.log.length<=150&&c.log.every(l=>typeof l.text==='string'&&(!l.check||isCheckResult(l.check))&&(l.damageFace===undefined||Number.isInteger(l.damageFace)&&l.damageFace>=1&&l.damageFace<=6)&&(l.healFace===undefined||Number.isInteger(l.healFace)&&l.healFace>=1&&l.healFace<=8)&&(l.damage===undefined||Number.isInteger(l.damage)&&l.damage>=0))
 }catch{return false}
}
