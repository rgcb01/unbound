import type {CheckRequest} from './dice'
import type {TraitContext,TraitId} from './traits'
import {traitPercent} from './traits'
export const DEITY_IDS=['dawnkeeper','lastLantern','muse','archivist','windmother','hearthkeeper','justicar','coinweigher','bannerbearer','twilightOracle','hornedHunter','veiledHand','deepScribe','oathforge','laughingStep'] as const
export type DeityId=typeof DEITY_IDS[number]
export type FaithId=DeityId|'none'
export const DEEDS=['prayer','mercy','alms','honestTrade','study','craft','hunt','travel','protect','respectDead','theft','cruelty','desecrate','deception','oathbreak','trespass','waste','arcane','secrets','endure','art','family','challenge'] as const
export type Deed=typeof DEEDS[number]
export const DEED_LABELS:Readonly<Record<Deed,string>>={
 prayer:'Pray',mercy:'Show mercy',alms:'Give alms',honestTrade:'Trade honestly',study:'Study knowledge',craft:'Practice a craft',hunt:'Hunt responsibly',travel:'Travel',protect:'Protect others',respectDead:'Honor the dead',theft:'Steal',cruelty:'Act cruelly',desecrate:'Profane a shrine',deception:'Deceive',oathbreak:'Break an oath',trespass:'Trespass',waste:'Waste resources',arcane:'Practice magic',secrets:'Uncover secrets',endure:'Endure hardship',art:'Create art',family:'Care for family',challenge:'Face a challenge'
}
interface Deity {
 readonly name:string;readonly circle:'Ninefold Covenant'|'Old Powers';readonly domain:string;
 readonly approves:readonly Deed[];readonly forbids:readonly Deed[];
 readonly blessing:readonly TraitContext[]
}
export const DEITIES:Readonly<Record<DeityId,Deity>>={
 dawnkeeper:{name:'The Dawnkeeper',circle:'Ninefold Covenant',domain:'Renewal, duty and perseverance',approves:['protect','endure','challenge'],forbids:['oathbreak','cruelty','desecrate'],blessing:['endurance']},
 lastLantern:{name:'The Last Lantern',circle:'Ninefold Covenant',domain:'Mortality, memory and peaceful endings',approves:['respectDead','mercy'],forbids:['desecrate','cruelty'],blessing:['mercy','warding']},
 muse:{name:'The Muse',circle:'Ninefold Covenant',domain:'Beauty, love and creation',approves:['art','craft','family'],forbids:['cruelty','waste'],blessing:['negotiation']},
 archivist:{name:'The Archivist',circle:'Ninefold Covenant',domain:'Learning, reason and truth',approves:['study','arcane','craft'],forbids:['deception','desecrate'],blessing:['arcane']},
 windmother:{name:'The Windmother',circle:'Ninefold Covenant',domain:'Nature, roads and freedom',approves:['travel','hunt','endure'],forbids:['waste','cruelty'],blessing:['wilderness','endurance']},
 hearthkeeper:{name:'The Hearthkeeper',circle:'Ninefold Covenant',domain:'Kinship, hospitality and compassion',approves:['mercy','family','alms'],forbids:['cruelty','theft'],blessing:['mercy','negotiation']},
 justicar:{name:'The Justicar',circle:'Ninefold Covenant',domain:'Justice, protection and restraint',approves:['protect','mercy','respectDead'],forbids:['theft','cruelty','oathbreak'],blessing:['mercy','warding']},
 coinweigher:{name:'The Coinweigher',circle:'Ninefold Covenant',domain:'Fair trade, work and prosperity',approves:['honestTrade','craft'],forbids:['theft','deception','waste'],blessing:['negotiation','smithing']},
 bannerbearer:{name:'The Bannerbearer',circle:'Ninefold Covenant',domain:'Courage, solidarity and honor',approves:['challenge','protect','endure'],forbids:['oathbreak','cruelty'],blessing:['endurance','group']},
 twilightOracle:{name:'The Twilight Oracle',circle:'Old Powers',domain:'Fate, thresholds and hidden visions',approves:['secrets','study','travel'],forbids:['oathbreak','desecrate'],blessing:['night','arcane']},
 hornedHunter:{name:'The Horned Hunter',circle:'Old Powers',domain:'The hunt, resilience and fair pursuit',approves:['hunt','challenge','endure'],forbids:['waste','cruelty'],blessing:['wilderness']},
 veiledHand:{name:'The Veiled Hand',circle:'Old Powers',domain:'Secrecy, shadows and stolen knowledge',approves:['secrets','theft','deception'],forbids:['oathbreak','desecrate'],blessing:['shadow','darkness']},
 deepScribe:{name:'The Deep Scribe',circle:'Old Powers',domain:'Forbidden knowledge and mysteries',approves:['study','secrets','arcane'],forbids:['waste','desecrate'],blessing:['arcane','darkness']},
 oathforge:{name:'The Oathforge',circle:'Old Powers',domain:'Honor, labor and protection of the rejected',approves:['craft','protect','endure'],forbids:['oathbreak','cruelty'],blessing:['smithing','endurance']},
 laughingStep:{name:'The Laughing Step',circle:'Old Powers',domain:'Wit, travel and resourcefulness',approves:['travel','deception','secrets'],forbids:['cruelty','waste'],blessing:['shadow','negotiation']},
}
export interface DevotionRecord {readonly deed:Deed;readonly minute:number;readonly delta:number;readonly favorAfter:number}
export interface Faith {
 readonly deity:FaithId;readonly favor:number;readonly rewardedDays:Readonly<Partial<Record<Deed,number>>>;
 readonly lastConversionDay:number|null;readonly history:readonly DevotionRecord[]
}
export function isFaithId(value:unknown):value is FaithId{return typeof value==='string'&&(value==='none'||DEITY_IDS.includes(value as DeityId))}
export function createFaith(deity:FaithId='none'):Faith{
 if(!isFaithId(deity))throw Error('Unknown faith.')
 return {deity,favor:deity==='none'?0:20,rewardedDays:{},lastConversionDay:null,history:[]}
}
export function devotionTier(favor:number):string{return favor===0?'Forsaken':favor<25?'Wavering':favor<50?'Acknowledged':favor<75?'Devoted':'Exalted'}
export function blessingStrength(faith:Faith):number{return faith.deity==='none'||faith.favor<50?0:faith.favor<75?1:2}
const dayOf=(minute:number)=>Math.floor(minute/1440)
export function baseDevotion(deity:FaithId,deed:Deed):number{
 if(deity==='none')return 0
 if(deed==='prayer')return 5
 const d=DEITIES[deity]
 return d.forbids.includes(deed)?-15:d.approves.includes(deed)?8:0
}
export function scaledDevotion(deity:FaithId,deed:Deed,traits:readonly TraitId[]):number{
 const base=baseDevotion(deity,deed)
 return Math.sign(base)*Math.round(Math.abs(base)*traitPercent(traits,base<0?'favorLoss':'favorGain')/100)
}
export function rewardUsed(faith:Faith,deed:Deed,minute:number):boolean{return faith.rewardedDays[deed]===dayOf(minute)}
export function applyDeed(faith:Faith,deed:Deed,minute:number,traits:readonly TraitId[]=[]):Faith{
 if(!DEEDS.includes(deed)||!Number.isSafeInteger(minute)||minute<0)throw Error('Invalid religious deed.')
 const change=scaledDevotion(faith.deity,deed,traits)
 if(change===0||(change>0&&rewardUsed(faith,deed,minute)))return faith
 const favor=Math.max(0,Math.min(100,faith.favor+change))
 return {...faith,favor,rewardedDays:change>0?{...faith.rewardedDays,[deed]:dayOf(minute)}:faith.rewardedDays,
 history:[...faith.history,{deed,minute,delta:favor-faith.favor,favorAfter:favor}].slice(-30)}
}
export function religiousCheck(faith:Faith,request:CheckRequest,contexts:readonly TraitContext[]):CheckRequest{
 const strength=blessingStrength(faith)
 if(faith.deity==='none'||!strength)return request
 const d=DEITIES[faith.deity],context=d.blessing.find(c=>contexts.includes(c))
 return context?{...request,modifiers:[...request.modifiers,{label:`${d.name} blessing (${context})`,value:strength}]}:request
}
export function conversionBlocked(faith:Faith,deity:FaithId,minute:number):string|undefined{
 if(!isFaithId(deity))return 'Unknown faith.'
 if(faith.deity===deity)return 'Already following this path.'
 if(faith.lastConversionDay===dayOf(minute))return 'Only one change of faith per day.'
 return undefined
}
export function convertFaith(faith:Faith,deity:FaithId,minute:number):Faith{
 if(!Number.isSafeInteger(minute)||minute<0)throw Error('Invalid time.')
 const blocked=conversionBlocked(faith,deity,minute);if(blocked)throw Error(blocked)
 return {...createFaith(deity),favor:deity==='none'?0:10,lastConversionDay:dayOf(minute)}
}
export function isFaith(value:unknown):value is Faith{
 if(!value||typeof value!=='object')return false
 const f=value as Faith
 if(!isFaithId(f.deity)||!Number.isSafeInteger(f.favor)||f.favor<0||f.favor>100||!f.rewardedDays||typeof f.rewardedDays!=='object'||Array.isArray(f.rewardedDays)||!Array.isArray(f.history)||f.history.length>30||(f.lastConversionDay!==null&&(!Number.isSafeInteger(f.lastConversionDay)||f.lastConversionDay<0)))return false
 if(f.deity==='none'&&(f.favor!==0||Object.keys(f.rewardedDays).length||f.history.length))return false
 for(const [key,day] of Object.entries(f.rewardedDays))if(!DEEDS.includes(key as Deed)||!Number.isSafeInteger(day)||day<0||baseDevotion(f.deity,key as Deed)<=0)return false
 let lastMinute=-1,lastFavor:number|undefined
 for(const record of f.history){
  if(!record||!DEEDS.includes(record.deed)||!Number.isSafeInteger(record.minute)||record.minute<0||record.minute<lastMinute||!Number.isSafeInteger(record.delta)||Math.abs(record.delta)>100||!Number.isSafeInteger(record.favorAfter)||record.favorAfter<0||record.favorAfter>100||record.favorAfter-record.delta<0||record.favorAfter-record.delta>100||(lastFavor!==undefined&&record.favorAfter!==lastFavor+record.delta))return false
  lastMinute=record.minute;lastFavor=record.favorAfter
 }
 return lastFavor===undefined||lastFavor===f.favor
}
