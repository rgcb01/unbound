import type {SkillId} from './character'
import type {CheckContext} from './ancestry'
import type {CheckRequest} from './dice'
export const ORIGINS=['prisoner','refugee','fallenNoble','orphan','deserter','caravan','outlaw','pilgrim','villager','foreigner','shipwrecked','freed'] as const
export const REGIONS=['riverlands','northernRanges','deepwood','volcanicReach','marshCoast','highlands','sunlands','centralPlains','summerset','orsinium'] as const
export const PROFESSIONS=['smith','alchemist','hunter','mercenary','thief','priest','merchant','miner','farmer','soldier','scholar','healer','sailor','explorer','untrained'] as const
export type OriginId=typeof ORIGINS[number]|'unbound'
export type RegionId=typeof REGIONS[number]|'unbound'
export type ProfessionId=typeof PROFESSIONS[number]
export type StartScene='crossroads'|'shelter'|'ridge'
export interface Background{readonly origin:OriginId;readonly region:RegionId;readonly profession:ProfessionId}
export const LEGACY_BACKGROUND:Background={origin:'unbound',region:'unbound',profession:'untrained'}
export const DEFAULT_BACKGROUND:Background={origin:'foreigner',region:'riverlands',profession:'untrained'}
interface KitItem{readonly name:string;readonly quantity:number}
interface Origin {name:string;description:string;scene:StartScene;intro:string;coins:number;skill?:SkillId;kit:readonly KitItem[]}
interface Region {name:string;description:string;context?:CheckContext}
interface Profession {name:string;description:string;primary?:SkillId;secondary?:SkillId;context?:CheckContext;kit:readonly KitItem[]}
const kit=(...names:string[]):KitItem[]=>names.map(name=>({name,quantity:1}))
export const ORIGIN_DATA:Readonly<Record<OriginId,Origin>>={
 unbound:{name:'Unbound past',description:'Neutral profile retained for older saves.',scene:'crossroads',intro:'Your journey begins at a lonely crossroads.',coins:0,kit:[]},
 prisoner:{name:'Former prisoner',description:'Released with few belongings and a chance to start again.',scene:'shelter',intro:'You have taken shelter after your release. No one here knows your past.',coins:2,skill:'lockpicking',kit:kit('Worn coat')},
 refugee:{name:'Refugee',description:'Driven far from a place you once called home.',scene:'shelter',intro:'You reach a wayside shelter after leaving your home behind.',coins:5,skill:'restoration',kit:kit('Blanket','Travel rations')},
 fallenNoble:{name:'Fallen noble',description:'Your family lost its position; your education remains.',scene:'crossroads',intro:'You leave your former estate behind, carrying what little remains.',coins:25,skill:'speech',kit:kit('Family signet','Travel cloak')},
 orphan:{name:'Orphan',description:'Learned independence through necessity.',scene:'shelter',intro:'You have spent the night in an empty shelter, as you often did growing up.',coins:3,skill:'sneak',kit:kit('Patchwork bag')},
 deserter:{name:'Deserter',description:'Abandoned a military obligation to find your own path.',scene:'ridge',intro:'From the ridge you watch the roads you once patrolled, free of your old command.',coins:10,skill:'block',kit:kit('Old service cloak')},
 caravan:{name:'Caravan child',description:'Grew up traveling between merchants and distant towns.',scene:'crossroads',intro:'You part ways with a traveling caravan at the old crossroads.',coins:15,skill:'speech',kit:kit('Trade token','Travel rations')},
 outlaw:{name:'Outlaw',description:'Survived outside lawful society, with a complicated past.',scene:'ridge',intro:'You keep to the high ground, away from the roads that remember your name.',coins:8,skill:'pickpocket',kit:kit('Dark cloak')},
 pilgrim:{name:'Pilgrim',description:'Left home in search of meaning and wisdom.',scene:'crossroads',intro:'You arrive at a crossroads on a pilgrimage of your own choosing.',coins:10,skill:'restoration',kit:kit('Prayer beads','Travel rations')},
 villager:{name:'Villager',description:'A rural community taught you the value of ordinary work.',scene:'crossroads',intro:'You leave your village to see what lies beyond familiar fields.',coins:12,skill:'alchemy',kit:kit('Work gloves','Travel rations')},
 foreigner:{name:'New arrival in Skyrim',description:'You crossed into Skyrim in search of a new life.',scene:'crossroads',intro:'You have crossed into unfamiliar country. Your journey begins at a lonely crossroads.',coins:10,skill:'lightArmor',kit:kit('Travel cloak','Travel rations')},
 shipwrecked:{name:'Shipwreck survivor',description:'Lost most possessions at sea and made it inland.',scene:'shelter',intro:'After the wreck, you have finally found shelter away from the coast.',coins:0,skill:'alteration',kit:kit('Salvaged blanket')},
 freed:{name:'Freed captive',description:'Survived captivity and now chooses their own future.',scene:'crossroads',intro:'For the first time in years, the road ahead belongs to you alone.',coins:1,skill:'twoHanded',kit:kit('Simple clothing')},
}
export const REGION_DATA:Readonly<Record<RegionId,Region>>={
 unbound:{name:'Unspecified region',description:'No regional familiarity.'},
 riverlands:{name:'Cyrodiil',description:'Fertile valleys, waterways and wooded villages.',context:'wilderness'},
 northernRanges:{name:'Skyrim',description:'Snowbound passes and hardy mountain settlements.',context:'cold'},
 deepwood:{name:'Valenwood',description:'Ancient forests, dim trails and isolated hamlets.',context:'darkness'},
 volcanicReach:{name:'Morrowind',description:'Ashlands with mines and hidden routes.',context:'shadow'},
 marshCoast:{name:'Black Marsh',description:'Estuaries, tidal wetlands and river ports.',context:'water'},
 highlands:{name:'High Rock',description:'Remote academies and mountain sanctuaries.',context:'arcane'},
 sunlands:{name:'Hammerfell',description:'Dry plains and long desert roads.',context:'endurance'},
 centralPlains:{name:'Elsweyr',description:'Trade routes linking settlements across varied terrain.',context:'negotiation'},
 summerset:{name:'Summerset Isles',description:'Island settlements, coastlines and arcane traditions.',context:'arcane'},
 orsinium:{name:'Orsinium region',description:'Mountain communities, metalworking and trade.',context:'smithing'},
}
export const PROFESSION_DATA:Readonly<Record<ProfessionId,Profession>>={
 smith:{name:'Smith',description:'Trained in metalwork and tool maintenance.',primary:'smithing',secondary:'heavyArmor',context:'smithing',kit:kit('Smithing hammer','Tongs')},
 alchemist:{name:'Alchemist',description:'Learned to prepare remedies and identify ingredients.',primary:'alchemy',secondary:'restoration',context:'wilderness',kit:kit('Mortar and pestle','Ingredient pouch')},
 hunter:{name:'Hunter',description:'Read tracks and hunt with patience.',primary:'archery',secondary:'sneak',context:'wilderness',kit:kit('Hunting bow','Skinning knife','Arrow bundle')},
 mercenary:{name:'Mercenary',description:'Earned a living guarding others and fighting for coin.',primary:'oneHanded',secondary:'heavyArmor',context:'endurance',kit:kit('Travel sword','Leather vest')},
 thief:{name:'Thief',description:'Learned locks and ways of avoiding attention.',primary:'lockpicking',secondary:'pickpocket',context:'shadow',kit:kit('Lockpicks','Dark cloak')},
 priest:{name:'Priest',description:'Studied ritual practice and healing; faith is chosen separately.',primary:'restoration',secondary:'alteration',context:'warding',kit:kit('Prayer book','Simple robes')},
 merchant:{name:'Merchant',description:'Learned negotiation and the rhythms of trade.',primary:'speech',secondary:'alchemy',context:'negotiation',kit:kit('Ledger','Trade weights')},
 miner:{name:'Miner',description:'Worked underground with stone and metal.',primary:'twoHanded',secondary:'smithing',context:'darkness',kit:kit('Pickaxe','Lantern')},
 farmer:{name:'Farmer',description:'Cultivated food and worked through harsh seasons.',primary:'alchemy',secondary:'twoHanded',context:'endurance',kit:kit('Hand sickle','Seed pouch')},
 soldier:{name:'Soldier',description:'Practiced disciplined defense and weapon drill.',primary:'block',secondary:'oneHanded',context:'endurance',kit:kit('Practice shield','Service boots')},
 scholar:{name:'Scholar',description:'Studied languages, archives and magical theory.',primary:'enchanting',secondary:'alteration',context:'arcane',kit:kit('Notebook','Writing kit')},
 healer:{name:'Healer',description:'Learned to care for injuries and illness.',primary:'restoration',secondary:'alchemy',context:'warding',kit:kit('Bandages','Herbal satchel')},
 sailor:{name:'Sailor',description:'Worked on ships and learned the ways of tides.',primary:'oneHanded',secondary:'lightArmor',context:'water',kit:kit('Rope','Sailing knife')},
 explorer:{name:'Explorer',description:'Navigated unfamiliar roads and ruins.',primary:'sneak',secondary:'lockpicking',context:'wilderness',kit:kit('Compass','Travel notebook')},
 untrained:{name:'Untrained',description:'No formal trade; free to learn any profession.',kit:[]},
}
function has<T extends string>(list:readonly T[],value:unknown):value is T{return typeof value==='string'&&list.includes(value as T)}
export function isBackground(value:unknown):value is Background{
 if(!value||typeof value!=='object')return false
 const b=value as Background
 return (b.origin==='unbound'||has(ORIGINS,b.origin))&&(b.region==='unbound'||has(REGIONS,b.region))&&has(PROFESSIONS,b.profession)
}
export function backgroundRank(b:Background,id:SkillId):number{
 const o=ORIGIN_DATA[b.origin],p=PROFESSION_DATA[b.profession]
 return (o.skill===id?5:0)+(p.primary===id?10:0)+(p.secondary===id?5:0)
}
export function startingKit(b:Background):KitItem[]{
 const items=new Map<string,number>()
 for(const item of [...ORIGIN_DATA[b.origin].kit,...PROFESSION_DATA[b.profession].kit])items.set(item.name,(items.get(item.name)??0)+item.quantity)
 return Array.from(items,([name,quantity])=>({name,quantity}))
}
export function backgroundCheck(b:Background,request:CheckRequest,contexts:readonly CheckContext[]=[]):CheckRequest{
 const region=REGION_DATA[b.region],profession=PROFESSION_DATA[b.profession]
 const modifiers=[...request.modifiers]
 if(region.context&&contexts.includes(region.context))modifiers.push({label:`${region.name} familiarity`,value:1})
 if(profession.context&&contexts.includes(profession.context))modifiers.push({label:`${profession.name} training`,value:1})
 return {...request,modifiers}
}
