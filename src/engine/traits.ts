import type {ResourceId,ResourceChanges,SkillId} from './character'
import type {CheckRequest} from './dice'
import type {CheckContext} from './ancestry'
export const TRAIT_IDS=['porter','loneWolf','scholar','merchant','arcaneGift','robust','acrobat','nocturnal','alchemist','devout','compassionate','oldWound','fortunate','ascetic','wanderer'] as const
export type TraitId=typeof TRAIT_IDS[number]
export const MAX_TRAITS=3
export const TRAIT_STATS=['carryCapacity','randomLoot','foodNeed','martialXp','magicXp','purchasePrice','staminaCost','movement','potionPotency','potionDuration','favorGain','favorLoss','physicalDamage','restRecovery','travelTime'] as const
export type TraitStat=typeof TRAIT_STATS[number]
export const TRAIT_CONTEXTS=['solo','group','daylight','night','mercy','coercion'] as const
export type TraitContext=CheckContext|typeof TRAIT_CONTEXTS[number]
export type Activity='travel'|'rest'
interface TraitDefinition{
 readonly name:string;readonly benefit:string;readonly drawback:string
 readonly stats?:Readonly<Partial<Record<TraitStat,number>>>
 readonly resources?:Readonly<ResourceChanges>
 readonly skillXp?:Readonly<Partial<Record<SkillId,number>>>
 readonly checks?:readonly {context:TraitContext|'all';value:number}[]
 readonly conflicts?:readonly TraitId[]
}
export const TRAITS:Readonly<Record<TraitId,TraitDefinition>>={
 porter:{name:'Porter',benefit:'+50% carrying capacity',drawback:'−25% random loot chance',stats:{carryCapacity:50,randomLoot:-25},conflicts:['acrobat']},
 loneWolf:{name:'Lone Wolf',benefit:'+2 checks when alone',drawback:'−2 group checks',checks:[{context:'solo',value:2},{context:'group',value:-2}]},
 scholar:{name:'Scholar',benefit:'+30% magical skill XP',drawback:'−20% martial skill XP',stats:{magicXp:30,martialXp:-20}},
 merchant:{name:'Bargainer',benefit:'−15% purchase prices',drawback:'−20% martial skill XP',stats:{purchasePrice:-15,martialXp:-20},conflicts:['fortunate']},
 arcaneGift:{name:'Arcane Gift',benefit:'+40 maximum Magicka',drawback:'−20 maximum Health',resources:{magicka:40,health:-20},conflicts:['robust']},
 robust:{name:'Robust Constitution',benefit:'+20 maximum Health',drawback:'+25% food need',resources:{health:20},stats:{foodNeed:25},conflicts:['arcaneGift','ascetic']},
 acrobat:{name:'Acrobat',benefit:'+20% tactical movement; −10% Stamina costs',drawback:'−30% carrying capacity',stats:{movement:20,staminaCost:-10,carryCapacity:-30},conflicts:['porter']},
 nocturnal:{name:'Nocturnal',benefit:'+2 checks at night',drawback:'−2 checks in daylight',checks:[{context:'night',value:2},{context:'daylight',value:-2}]},
 alchemist:{name:'Apothecary',benefit:'+25% potion potency; +20% Alchemy XP',drawback:'−20% potion duration; −15% Restoration XP',stats:{potionPotency:25,potionDuration:-20},skillXp:{alchemy:20,restoration:-15}},
 devout:{name:'Devout',benefit:'+25% favor gain; +1 warding checks',drawback:'+50% favor loss; −1 shadow checks',stats:{favorGain:25,favorLoss:50},checks:[{context:'warding',value:1},{context:'shadow',value:-1}]},
 compassionate:{name:'Compassionate',benefit:'+2 merciful actions',drawback:'−2 coercive actions',checks:[{context:'mercy',value:2},{context:'coercion',value:-2}]},
 oldWound:{name:'Old Wound',benefit:'+20% physical attack damage',drawback:'+25% Stamina costs',stats:{physicalDamage:20,staminaCost:25}},
 fortunate:{name:'Fortunate',benefit:'+1 to checks',drawback:'+15% purchase prices',stats:{purchasePrice:15},checks:[{context:'all',value:1}],conflicts:['merchant']},
 ascetic:{name:'Ascetic',benefit:'−20% food need',drawback:'−25% rest recovery',stats:{foodNeed:-20,restRecovery:-25},conflicts:['robust']},
 wanderer:{name:'Wanderer',benefit:'−20% travel time',drawback:'−20% rest recovery',stats:{travelTime:-20,restRecovery:-20}},
}
export function isTraitId(value:unknown):value is TraitId{return typeof value==='string'&&TRAIT_IDS.includes(value as TraitId)}
export function traitSelectionError(ids:readonly TraitId[]):string|undefined{
 if(!Array.isArray(ids)||ids.some(id=>!isTraitId(id)))return 'Unknown trait.'
 if(new Set(ids).size!==ids.length)return 'Traits cannot be repeated.'
 if(ids.length>MAX_TRAITS)return `Choose up to ${MAX_TRAITS} traits.`
 for(const id of ids as readonly TraitId[]){const conflict=TRAITS[id].conflicts?.find(c=>ids.includes(c));if(conflict)return `${TRAITS[id].name} conflicts with ${TRAITS[conflict].name}.`}
 return undefined
}
export function isTraitSelection(value:unknown):value is readonly TraitId[]{return Array.isArray(value)&&!traitSelectionError(value)}
export function traitPercent(ids:readonly TraitId[],stat:TraitStat):number{
 return 100+ids.reduce((sum,id)=>sum+(TRAITS[id].stats?.[stat]??0),0)
}
export function traitResource(ids:readonly TraitId[],resource:ResourceId):number{
 return ids.reduce((sum,id)=>sum+(TRAITS[id].resources?.[resource]??0),0)
}
export function traitExperience(ids:readonly TraitId[],skill:SkillId,group:'Warrior'|'Mage'|'Rogue',base:number):number{
 if(!Number.isSafeInteger(base)||base<0)throw Error('Invalid experience.')
 const groupBonus=group==='Warrior'?traitPercent(ids,'martialXp')-100:group==='Mage'?traitPercent(ids,'magicXp')-100:0
 const skillBonus=ids.reduce((sum,id)=>sum+(TRAITS[id].skillXp?.[skill]??0),0)
 return base===0?0:Math.max(1,Math.floor(base*(100+groupBonus+skillBonus)/100))
}
export function traitCheck(ids:readonly TraitId[],request:CheckRequest,contexts:readonly TraitContext[]):CheckRequest{
 const modifiers=[...request.modifiers]
 for(const id of ids)for(const rule of TRAITS[id].checks??[])if(rule.context==='all'||contexts.includes(rule.context))
   modifiers.push({label:`${TRAITS[id].name} (${rule.context})`,value:rule.value})
 return {...request,modifiers}
}
export function timeContext(minute:number):TraitContext{return minute%1440>=360&&minute%1440<1080?'daylight':'night'}
export function adjustedTravelTime(ids:readonly TraitId[],minutes:number,activities:readonly Activity[]=[]):number{
 return activities.includes('travel')&&minutes>0?Math.max(1,Math.round(minutes*traitPercent(ids,'travelTime')/100)):minutes
}
export function adjustedCosts(ids:readonly TraitId[],changes:ResourceChanges={}):ResourceChanges{
 const stamina=changes.stamina
 return stamina!==undefined&&stamina<0?{...changes,stamina:-Math.ceil(-stamina*traitPercent(ids,'staminaCost')/100)}:{...changes}
}
export function adjustedRecovery(ids:readonly TraitId[],changes:ResourceChanges={},activities:readonly Activity[]=[]):ResourceChanges{
 if(!activities.includes('rest'))return {...changes}
 return Object.fromEntries(Object.entries(changes).map(([key,value])=>[key,value>0?Math.floor(value*traitPercent(ids,'restRecovery')/100):value]))
}
export function adjustedPrice(ids:readonly TraitId[],price:number):number{
 return price>0?Math.max(1,Math.round(price*traitPercent(ids,'purchasePrice')/100)):price
}
export function carryingCapacity(ids:readonly TraitId[],base:number):number{
 if(!Number.isFinite(base)||base<0)throw Error('Invalid capacity.')
 return base*traitPercent(ids,'carryCapacity')/100
}
export type LootSource='random'|'authored'|'equipped'
export function lootChance(ids:readonly TraitId[],base:number,source:LootSource):number{
 if(!Number.isFinite(base)||base<0||base>1)throw Error('Invalid probability.')
 return source==='random'?Math.min(1,base*traitPercent(ids,'randomLoot')/100):base
}
