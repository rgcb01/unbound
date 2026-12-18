import type {CheckRequest} from './dice'
import type {ResourceChanges,ResourceId} from './character'
import type {TraitContext} from './traits'
export const CONSTELLATIONS=['vanguard','arcanist','shadow','wayfarer','heart','tower','scale','seeker','lantern','anchor','mirror','serpent','forge'] as const
export type ConstellationId=typeof CONSTELLATIONS[number]
export type SignId=ConstellationId|'none'
type Power={readonly kind:'restore';readonly name:string;readonly restore:ResourceChanges}|{readonly kind:'surge';readonly name:string;readonly bonus:number;readonly contexts:readonly TraitContext[]}
interface Constellation {
 readonly name:string;readonly family:'Guardian'|'Wandering stars'|'Veiled star'
 readonly description:string;readonly resources?:ResourceChanges
 readonly contexts:readonly TraitContext[];readonly power:Power
}
export const SIGNS:Readonly<Record<ConstellationId,Constellation>>={
 vanguard:{name:'The Vanguard',family:'Guardian',description:'Strength to withstand hardship.',resources:{health:10},contexts:['endurance'],power:{kind:'restore',name:'Second Wind',restore:{health:25}}},
 arcanist:{name:'The Arcanist',family:'Guardian',description:'A source of inner arcane energy.',resources:{magicka:20},contexts:['arcane'],power:{kind:'restore',name:'Starlight Reservoir',restore:{magicka:25}}},
 shadow:{name:'The Shadow',family:'Guardian',description:'Quiet movement and concealment.',contexts:['shadow','darkness'],power:{kind:'surge',name:'Veil of Night',bonus:3,contexts:['shadow','darkness']}},
 wayfarer:{name:'The Wayfarer',family:'Wandering stars',description:'Endurance on distant trails.',resources:{stamina:10},contexts:['wilderness'],power:{kind:'restore',name:'Trail Resolve',restore:{stamina:25}}},
 heart:{name:'The Heart',family:'Wandering stars',description:'Compassion and resilience.',contexts:['mercy'],power:{kind:'restore',name:'Gentle Renewal',restore:{health:15,magicka:15}}},
 tower:{name:'The Bastion',family:'Wandering stars',description:'Protection against unseen threats.',resources:{health:10},contexts:['warding'],power:{kind:'surge',name:'Starward',bonus:3,contexts:['warding']}},
 scale:{name:'The Balance',family:'Wandering stars',description:'Persuasive judgment and fair exchange.',contexts:['negotiation'],power:{kind:'surge',name:'Measured Word',bonus:3,contexts:['negotiation']}},
 seeker:{name:'The Seeker',family:'Wandering stars',description:'Insight into arcane mysteries.',contexts:['arcane'],power:{kind:'surge',name:'Moment of Clarity',bonus:3,contexts:['arcane']}},
 lantern:{name:'The Lantern',family:'Wandering stars',description:'A guiding light in uncertainty.',contexts:['darkness'],power:{kind:'surge',name:'Guiding Spark',bonus:2,contexts:[]}},
 anchor:{name:'The Anchor',family:'Wandering stars',description:'Steadiness through exertion.',resources:{stamina:10},contexts:['endurance'],power:{kind:'restore',name:'Steady Breath',restore:{stamina:20,health:10}}},
 mirror:{name:'The Mirror',family:'Wandering stars',description:'Awareness of hidden influence.',contexts:['warding'],power:{kind:'surge',name:'Reflected Insight',bonus:3,contexts:['warding','darkness']}},
 serpent:{name:'The Serpent',family:'Veiled star',description:'Unsettling wit and subtle influence.',contexts:['coercion','shadow'],power:{kind:'surge',name:'Forked Whisper',bonus:3,contexts:['coercion','shadow']}},
 forge:{name:'The Forge',family:'Wandering stars',description:'Patience and precision in creation.',contexts:['smithing'],power:{kind:'surge',name:'Perfect Strike',bonus:3,contexts:['smithing']}},
}
export interface Celestial {
 readonly sign:SignId
 readonly lastPowerDay:number|null
 readonly chargeDay:number|null
 readonly lastAttuneDay:number|null
}
export const dayIndex=(minute:number)=>Math.floor(minute/1440)
export function isSignId(value:unknown):value is SignId{return typeof value==='string'&&(value==='none'||CONSTELLATIONS.includes(value as ConstellationId))}
export function createCelestial(sign:SignId='none'):Celestial{
 if(!isSignId(sign))throw Error('Unknown constellation.')
 return {sign,lastPowerDay:null,chargeDay:null,lastAttuneDay:null}
}
export function signResource(sign:SignId,id:ResourceId):number{return sign==='none'?0:SIGNS[sign].resources?.[id]??0}
export function isCelestial(value:unknown):value is Celestial{
 if(!value||typeof value!=='object')return false
 const c=value as Celestial
 if(!isSignId(c.sign)||!([c.lastPowerDay,c.chargeDay,c.lastAttuneDay].every(v=>v===null||(Number.isSafeInteger(v)&&v>=0))))return false
 if(c.chargeDay!==null&&(c.sign==='none'||SIGNS[c.sign].power.kind!=='surge'||c.chargeDay!==c.lastPowerDay||(c.lastAttuneDay!==null&&c.chargeDay<c.lastAttuneDay)))return false
 return true
}
export function powerBlocked(c:Celestial,minute:number):string|undefined{
 if(c.sign==='none')return 'No constellation selected.'
 if(c.lastPowerDay===dayIndex(minute))return 'Power already used today.'
 return undefined
}
export function activatePower(c:Celestial,minute:number):{celestial:Celestial;restore:ResourceChanges}{
 if(!Number.isSafeInteger(minute)||minute<0)throw Error('Invalid time.')
 const blocked=powerBlocked(c,minute);if(blocked||c.sign==='none')throw Error(blocked??'No constellation.')
 const power=SIGNS[c.sign].power,day=dayIndex(minute)
 return {celestial:{...c,lastPowerDay:day,chargeDay:power.kind==='surge'?day:null},restore:power.kind==='restore'?{...power.restore}:{}}
}
export function signCheck(c:Celestial,request:CheckRequest,contexts:readonly TraitContext[],minute:number):{request:CheckRequest;celestial:Celestial}{
 if(c.sign==='none')return {request,celestial:c}
 const sign=SIGNS[c.sign],modifiers=[...request.modifiers]
 const matched=sign.contexts.find(context=>contexts.includes(context))
 if(matched)modifiers.push({label:`${sign.name} affinity (${matched})`,value:1})
 let celestial=c.chargeDay!==null&&c.chargeDay!==dayIndex(minute)?{...c,chargeDay:null}:c
 const power=sign.power
 if(celestial.chargeDay!==null&&power.kind==='surge'&&(!power.contexts.length||power.contexts.some(context=>contexts.includes(context)))){
  modifiers.push({label:power.name,value:power.bonus})
  celestial={...celestial,chargeDay:null}
 }
 return {request:{...request,modifiers},celestial}
}
export function attuneBlocked(c:Celestial,sign:SignId,minute:number):string|undefined{
 if(!isSignId(sign))return 'Unknown constellation.'
 if(c.sign===sign)return 'Already attuned.'
 if(c.lastAttuneDay===dayIndex(minute))return 'Only one attunement change per day.'
 return undefined
}
export function attuneSign(c:Celestial,sign:SignId,minute:number):Celestial{
 if(!Number.isSafeInteger(minute)||minute<0)throw Error('Invalid time.')
 const blocked=attuneBlocked(c,sign,minute);if(blocked)throw Error(blocked)
 return {...c,sign,chargeDay:null,lastAttuneDay:dayIndex(minute)}
}
