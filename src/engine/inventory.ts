import {startingKit,type Background} from './background'
import {carryingCapacity,lootChance,adjustedPrice,traitPercent,type TraitId} from './traits'
import {randomFace,type RandomSource} from './dice'
import {adjustResources,changeCoins,type Character} from './character'
export type Slot='main'|'off'|'body'|'feet'
export interface Item {weight:number;price:number;kind:'weapon'|'armor'|'consumable'|'misc';slot?:Slot;twoHanded?:boolean;damage?:number;armor?:number;heal?:number;quest?:boolean}
const misc=(weight:number,price:number):Item=>({weight,price,kind:'misc'})
const weapon=(weight:number,price:number,damage:number,twoHanded=false):Item=>({weight,price,kind:'weapon',slot:'main',damage,twoHanded})
const armor=(weight:number,price:number,value:number,slot:Slot='body'):Item=>({weight,price,kind:'armor',slot,armor:value})
const dose=(weight:number,price:number,heal:number):Item=>({weight,price,kind:'consumable',heal})
export const ITEMS:Readonly<Record<string,Item>>={
 'Worn coat':armor(1,3,1),'Blanket':misc(2,3),'Travel rations':misc(.5,2),'Family signet':misc(.1,20),'Travel cloak':armor(1,5,1),'Patchwork bag':misc(.5,2),'Old service cloak':armor(1,7,1),'Trade token':misc(.1,2),'Dark cloak':armor(1,6,1),'Prayer beads':misc(.1,3),'Work gloves':misc(.2,2),'Salvaged blanket':misc(2,2),'Simple clothing':armor(.5,2,0),
 'Smithing hammer':misc(2,10),'Tongs':misc(.5,4),'Mortar and pestle':misc(1,8),'Ingredient pouch':misc(.5,4),'Hunting bow':weapon(2,20,6,true),'Skinning knife':weapon(.5,5,3),'Travel sword':weapon(3,25,7),'Leather vest':armor(3,15,3),'Lockpicks':misc(.1,3),'Prayer book':misc(.5,6),'Simple robes':armor(1,5,0),'Ledger':misc(.5,5),'Trade weights':misc(2,6),'Pickaxe':weapon(4,12,5,true),'Lantern':misc(1,7),'Hand sickle':weapon(1,6,3),'Seed pouch':misc(.5,2),'Practice shield':armor(3,10,2,'off'),'Service boots':armor(1,6,1,'feet'),'Notebook':misc(.3,4),'Writing kit':misc(.5,5),'Bandages':dose(.2,4,10),'Herbal satchel':misc(.5,5),'Rope':misc(2,6),'Sailing knife':weapon(.5,5,3),'Compass':misc(.2,12),'Travel notebook':misc(.3,4),
 'Iron dagger':weapon(1,8,4),'Iron sword':weapon(3,22,7),'Wooden shield':armor(3,12,2,'off'),'Padded vest':armor(3,14,2),'Healing draught':dose(.3,8,25),'Iron ingot':misc(5,8),'Copper ring':misc(.1,12),'Iron boots':armor(3,14,2,'feet'),'Iron greatsword':weapon(6,35,10,true),'Arrow bundle':misc(.5,4),'Arrow':misc(.1,1),'Calibration seal':{kind:'misc',weight:.5,price:0,quest:true},'Engineer’s brooch':misc(.2,18),'Bronze pressure core':misc(2,28),'Relay crystal':misc(.3,15),
}
export type Stock=Readonly<Record<string,number>>
export type Equipment=Partial<Record<Slot,string>>
export const CONTAINERS={garrison:{scene:'supply',label:'Emergency supply chest',fixed:{'Iron dagger':1,'Bandages':2,'Padded vest':1},random:'Healing draught',chance:.60},ridge:{scene:'ridge',label:'Abandoned trail cache',fixed:{'Travel rations':1},random:'Copper ring',chance:.40},archiveHall:{scene:'archiveHall',label:'Surveying supply crate',fixed:{'Bandages':2,'Arrow bundle':1},random:'Healing draught',chance:.50},archiveSecret:{scene:'archiveSecret',label:'Engineers’ coffer',fixed:{'Engineer’s brooch':1,'Iron sword':1},random:'Copper ring',chance:.65}} as const
export type ContainerId=keyof typeof CONTAINERS
export interface Cache {remaining:Stock;roll:number;chance:number}
export const SHOPS={smithy:{'Iron sword':2,'Iron greatsword':1,'Wooden shield':2,'Padded vest':2,'Iron boots':2,'Iron ingot':5,'Arrow bundle':4},inn:{'Healing draught':3,'Bandages':5,'Travel rations':6}} as const
export type ShopId=keyof typeof SHOPS
export interface Inventory {items:Stock;equipment:Equipment;caches:Partial<Record<ContainerId,Cache>>;shops:Record<ShopId,Stock>}
const SLOTS:Slot[]=['main','off','body','feet']
export const weight=(items:Stock)=>Math.round(Object.entries(items).reduce((n,[id,q])=>n+ITEMS[id].weight*q,0)*100)/100
export const capacity=(traits:readonly TraitId[])=>carryingCapacity(traits,30)
export const buyPrice=(id:string,traits:readonly TraitId[])=>adjustedPrice(traits,ITEMS[id].price)
export const sellPrice=(id:string)=>Math.max(1,Math.floor(ITEMS[id].price/2))
export const newInventory=(background:Background):Inventory=>({items:Object.fromEntries(startingKit(background).map(x=>[x.name,x.quantity])),equipment:{},caches:{},shops:{smithy:{...SHOPS.smithy},inn:{...SHOPS.inn}}})
const isItem=(id:string)=>Object.hasOwn(ITEMS,id)
function isStock(x:unknown):x is Stock{return !!x&&typeof x==='object'&&!Array.isArray(x)&&Object.entries(x).every(([id,q])=>isItem(id)&&Number.isSafeInteger(q)&&q>0&&q<=999)}
export function isInventory(x:unknown,traits:readonly TraitId[]):x is Inventory{
 if(!x||typeof x!=='object')return false
 const v=x as Inventory
 if(!isStock(v.items)||weight(v.items)>capacity(traits)||!v.equipment||typeof v.equipment!=='object'||Array.isArray(v.equipment)||!v.caches||typeof v.caches!=='object'||Array.isArray(v.caches)||!v.shops||Object.keys(v.shops).length!==2||!isStock(v.shops.smithy)||!isStock(v.shops.inn))return false
 if(!Object.entries(v.equipment).every(([slot,id])=>SLOTS.includes(slot as Slot)&&isItem(id)&&ITEMS[id].slot===slot&&v.items[id]>0))return false
 if(v.equipment.main&&ITEMS[v.equipment.main].twoHanded&&v.equipment.off)return false
 return Object.entries(v.caches).every(([id,c])=>Object.hasOwn(CONTAINERS,id)&&!!c&&Number.isInteger(c.roll)&&c.roll>=1&&c.roll<=100&&c.chance===lootChance(traits,CONTAINERS[id as ContainerId].chance,'random')&&isStock(c.remaining)&&Object.entries(c.remaining).every(([item,n])=>n<=((CONTAINERS[id as ContainerId].fixed as Stock)[item]??0)+(item===CONTAINERS[id as ContainerId].random&&c.roll<=c.chance*100?1:0)))
}
function alter(stock:Stock,id:string,delta:number):Stock{
 if(!isItem(id))throw Error('Unknown item.')
 const q=(stock[id]??0)+delta
 if(!Number.isSafeInteger(q)||q<0||q>999)throw Error('Invalid quantity.')
 const next={...stock};if(q===0)delete next[id];else next[id]=q;return next
}
export function addItem(v:Inventory,id:string,traits:readonly TraitId[]):Inventory{
 const items=alter(v.items,id,1);if(weight(items)>capacity(traits))throw Error('Not enough carrying capacity.');return {...v,items}
}
export function removeItem(v:Inventory,id:string):Inventory{
 const items=alter(v.items,id,-1),equipment={...v.equipment}
 if(!items[id])for(const slot of SLOTS)if(equipment[slot]===id)delete equipment[slot]
 return {...v,items,equipment}
}
export function equip(v:Inventory,id:string):Inventory{
 const item=ITEMS[id];if(!isItem(id)||!item.slot||!v.items[id])throw Error('Item cannot be equipped.')
 const equipment={...v.equipment}
 if(equipment[item.slot]===id){delete equipment[item.slot];return {...v,equipment}}
 if(item.twoHanded)delete equipment.off
 if(item.slot==='off'&&equipment.main&&ITEMS[equipment.main].twoHanded)delete equipment.main
 equipment[item.slot]=id
 return {...v,equipment}
}
export function openCache(v:Inventory,id:ContainerId,traits:readonly TraitId[],source:RandomSource=randomFace):Inventory{
 if(v.caches[id])throw Error('Already searched.')
 const def=CONTAINERS[id],chance=lootChance(traits,def.chance,'random'),roll=source(100)
 if(!Number.isInteger(roll)||roll<1||roll>100)throw Error('Invalid roll.')
 const remaining:Stock={...def.fixed,...(roll<=chance*100?{[def.random]:1}:{})}
 return {...v,caches:{...v.caches,[id]:{remaining,roll,chance}}}
}
export function takeLoot(v:Inventory,id:ContainerId,item:string,traits:readonly TraitId[]):Inventory{
 const cache=v.caches[id];if(!cache)throw Error('Search first.')
 const remaining=alter(cache.remaining,item,-1),next=addItem(v,item,traits)
 return {...next,caches:{...v.caches,[id]:{...cache,remaining}}}
}
export function trade(v:Inventory,c:Character,shop:ShopId,id:string,buy:boolean){
 if(!isItem(id)||ITEMS[id].quest)throw Error('Item cannot be traded.')
 const price=buy?buyPrice(id,c.traits):sellPrice(id)
 const stock=alter(v.shops[shop],id,buy?-1:1)
 const inventory=buy?addItem(v,id,c.traits):removeItem(v,id)
 return {inventory:{...inventory,shops:{...inventory.shops,[shop]:stock}},character:changeCoins(c,buy?-price:price),price}
}
export function useItem(v:Inventory,c:Character,id:string){
 if(!isItem(id)||!ITEMS[id].heal||!v.items[id])throw Error('Not a usable item.')
 if(c.resources.health.current===c.resources.health.max)throw Error('Health is full.')
 const heal=Math.max(1,Math.round(ITEMS[id].heal!*(id==='Healing draught'?traitPercent(c.traits,'potionPotency'):100)/100))
 return {inventory:removeItem(v,id),character:adjustResources(c,{health:heal})}
}
