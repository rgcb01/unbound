export const FLAGS=['ledger','repairAdvice','trail','sidePassage','repairPassage','heardKeeper','suspicious','helpedMara','channelKnown','askedGuard','freedHands','clearedPapers','crisis','volunteered','rescuedWorker','maintenanceKey','usedSupplies','litBeacon','escapedRoad','escapedWater','escapedTower','skirmishWon','skirmishRetreated','archiveOffered','archiveAccepted','archiveGuide','archiveTrapKnown','archiveTrapSafe','archiveTrapTriggered','archiveGuardParley','archiveGuardSneak','archiveGuardDefeated','archiveGuardRetreated','archiveInscription','archiveDoorOpen','archiveWrongFirst','archiveWrongSecond','archiveSecret','archiveRecovered','archiveDelivered','archiveClaimed','reachedVillage','reportedFlood','wardenKnown','wardenDormant','wardenDefeated','wardenRetreated','roadSupplies','originExplained','choseImperial','choseStormcloak','choseIndependent','heardDragonRumor','roadAidEarned','roadAidTaken','arrivalAccount','rescueThanks','raidersHeard','skirmishParley','skirmishIntimidated','skirmishBypass','skirmishBarter','skirmishHealed','raidersReported'] as const
export const HELGEN_SKIRMISH_END=['skirmishWon','skirmishRetreated','skirmishParley','skirmishIntimidated','skirmishBypass','skirmishBarter','skirmishHealed'] as const
export const NPCS=['ilen','bera','tavin','voss','ren','mara','elric'] as const
export const STAGES=['unknown','offered','accepted','completed'] as const
export const RESOLUTIONS=['negotiated','paid','stealth','evidence','repair','intimidated'] as const
export type Flag=typeof FLAGS[number]
export type Npc=typeof NPCS[number]
export type Stage=typeof STAGES[number]
export type Resolution=typeof RESOLUTIONS[number]
export interface World {quest:Stage;resolution:Resolution|null;flags:readonly Flag[];trust:Record<Npc,number>}
export interface WorldCondition {all?:readonly Flag[];any?:readonly Flag[];none?:readonly Flag[];stages?:readonly Stage[];resolved?:boolean}
export interface WorldEffect {flags?:readonly Flag[];trust?:Partial<Record<Npc,number>>;quest?:Stage;resolution?:Resolution}
export const REWARD=20
export function createWorld():World{return {quest:'unknown',resolution:null,flags:[],trust:{ilen:0,bera:0,tavin:0,voss:0,ren:0,mara:0,elric:0}}}
export function matchesWorld(w:World,c?:WorldCondition):boolean{return !c||((!c.all||c.all.every(f=>w.flags.includes(f)))&&(!c.any||c.any.some(f=>w.flags.includes(f)))&&(!c.none||c.none.every(f=>!w.flags.includes(f)))&&(!c.stages||c.stages.includes(w.quest))&&(c.resolved===undefined||c.resolved===!!w.resolution))}
export function changeWorld(w:World,e?:WorldEffect):{world:World;reward:number}{
 if(!e)return {world:w,reward:0}
 const quest=e.quest??w.quest
 if(e.quest&&!(w.quest==='unknown'&&quest==='offered'||w.quest==='offered'&&quest==='accepted'||w.quest==='accepted'&&quest==='completed'&&w.resolution))throw Error('Invalid quest transition.')
 if(e.resolution&&w.resolution)throw Error('The courier is already free.')
 const trust={...w.trust}
 for(const n of NPCS)trust[n]=Math.max(-3,Math.min(3,trust[n]+(e.trust?.[n]??0)))
 const world:World={quest,resolution:e.resolution??w.resolution,flags:[...new Set([...w.flags,...e.flags??[]])],trust}
 if(!isWorld(world))throw Error('Invalid world state.')
 const reward=(quest==='completed'&&w.quest!=='completed'?REWARD:0)+(world.flags.includes('archiveClaimed')&&!w.flags.includes('archiveClaimed')?35:0)
 return {world,reward}
}
export function isWorld(x:unknown):x is World{
 if(!x||typeof x!=='object')return false
 const w=x as World
 return STAGES.includes(w.quest)&&(w.resolution===null||RESOLUTIONS.includes(w.resolution))&&(w.quest!=='completed'||!!w.resolution)&&Array.isArray(w.flags)&&w.flags.every(f=>FLAGS.includes(f))&&new Set(w.flags).size===w.flags.length&&(!w.flags.includes('archiveAccepted')||w.flags.includes('archiveOffered'))&&(!w.flags.includes('archiveDelivered')||w.flags.includes('archiveRecovered'))&&(!w.flags.includes('archiveClaimed')||w.flags.includes('archiveDelivered')&&w.flags.includes('archiveAccepted'))&&!!w.trust&&Object.keys(w.trust).length===NPCS.length&&NPCS.every(n=>Number.isInteger(w.trust[n])&&Math.abs(w.trust[n])<=3)
}
