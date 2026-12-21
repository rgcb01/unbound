import type {SkillId,ResourceId} from './character'
import type {CheckRequest} from './dice'
export const ANCESTRIES=['highElf','woodElf','darkElf','marshkin','spellborn','heartlander','catfolk','northerner','orc','duneborn'] as const
export type AncestryId=typeof ANCESTRIES[number]
export type HeritageId=AncestryId|'unbound'
export const CONTEXTS=['arcane','wilderness','shadow','water','warding','negotiation','darkness','cold','smithing','endurance'] as const
export type CheckContext=typeof CONTEXTS[number]
export const DAMAGE_TYPES=['physical','fire','frost','shock','poison','arcane'] as const
export type DamageType=typeof DAMAGE_TYPES[number]
export type Capability='waterBreathing'|'lowLightVision'
interface HeritageDefinition {
 readonly name:string;readonly description:string
 readonly affinities:Readonly<Partial<Record<SkillId,number>>>
 readonly resources:Readonly<Partial<Record<ResourceId,number>>>
 readonly resistances:Readonly<Partial<Record<DamageType,number>>>
 readonly contexts:readonly CheckContext[]
 readonly capabilities:readonly Capability[]
}
export const HERITAGES:Readonly<Record<HeritageId,HeritageDefinition>>={
 unbound:{name:'Unbound heritage',description:'Neutral profile retained for older saves.',affinities:{},resources:{},resistances:{},contexts:[],capabilities:[]},
 highElf:{name:'Altmer (High Elf)',description:'Elven ancestry with an affinity for magical study; origins and professions remain independent.',affinities:{alteration:10,enchanting:5,illusion:5},resources:{magicka:20},resistances:{},contexts:['arcane'],capabilities:[]},
 woodElf:{name:'Bosmer (Wood Elf)',description:'Forest communities known for tracking and woodland craft.',affinities:{archery:10,sneak:5,alchemy:5},resources:{},resistances:{poison:20},contexts:['wilderness'],capabilities:[]},
 darkElf:{name:'Dunmer (Dark Elf)',description:'People of volcanic highlands, adapted to heat and shadow.',affinities:{destruction:10,lightArmor:5,illusion:5},resources:{},resistances:{fire:30},contexts:['shadow'],capabilities:[]},
 marshkin:{name:'Argonian',description:'Amphibious travelers of river deltas and flooded forests.',affinities:{lockpicking:10,restoration:5,sneak:5},resources:{},resistances:{poison:25},contexts:['water'],capabilities:['waterBreathing']},
 spellborn:{name:'Breton',description:'Humans with a tradition of ward-making and arcane study.',affinities:{conjuration:10,restoration:5,alteration:5},resources:{},resistances:{arcane:25},contexts:['warding'],capabilities:[]},
 heartlander:{name:'Imperial',description:'Humans from river towns and agricultural trade routes.',affinities:{speech:10,oneHanded:5,block:5},resources:{},resistances:{},contexts:['negotiation'],capabilities:[]},
 catfolk:{name:'Khajiit',description:'Feline ancestry with keen senses in dim environments; any background is possible.',affinities:{sneak:10,pickpocket:5,alchemy:5},resources:{},resistances:{},contexts:['darkness'],capabilities:['lowLightVision']},
 northerner:{name:'Nord',description:'Humans accustomed to mountain winters and harsh terrain.',affinities:{twoHanded:10,lightArmor:5,smithing:5},resources:{},resistances:{frost:30},contexts:['cold'],capabilities:[]},
 orc:{name:'Orc (Orsimer)',description:'People with a strong tradition of metalworking and martial discipline.',affinities:{smithing:10,heavyArmor:5,block:5},resources:{health:20},resistances:{},contexts:['smithing'],capabilities:[]},
 duneborn:{name:'Redguard',description:'Humans from dry plateaus and desert trade routes.',affinities:{oneHanded:10,block:5,archery:5},resources:{stamina:20},resistances:{},contexts:['endurance'],capabilities:[]},
}
export const CAPABILITY_LABEL:Record<Capability,string>={waterBreathing:'Water breathing',lowLightVision:'Low-light vision'}
export function isHeritageId(value:unknown):value is HeritageId{return typeof value==='string'&&(value==='unbound'||ANCESTRIES.includes(value as AncestryId))}
export function initialRank(id:HeritageId,skill:SkillId):number{return 15+(HERITAGES[id].affinities[skill]??0)}
export function initialResource(id:HeritageId,resource:ResourceId):number{return 100+(HERITAGES[id].resources[resource]??0)}
export function hasCapability(id:HeritageId,capability:Capability):boolean{return HERITAGES[id].capabilities.includes(capability)}
export function contextualCheck(id:HeritageId,request:CheckRequest,contexts:readonly CheckContext[]=[]):CheckRequest{
 const heritage=HERITAGES[id]
 const matching=heritage.contexts.find(c=>contexts.includes(c))
 return matching?{...request,modifiers:[...request.modifiers,{label:`${heritage.name} affinity (${matching})`,value:2}]}:request
}
export function resolveDamage(id:HeritageId,type:DamageType,raw:number){
 if(!DAMAGE_TYPES.includes(type)||!Number.isSafeInteger(raw)||raw<0||raw>100000)throw Error('Invalid damage.')
 const resistance=HERITAGES[id].resistances[type]??0
 return {raw,type,resistance,applied:Math.ceil(raw*(100-resistance)/100)}
}
