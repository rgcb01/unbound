import {performCheck,probabilities,modifierTotal,type CheckRequest,type CheckResult,type Outcome,type RandomSource} from './dice'
import {createCharacter,activateCelestial,attuneCharacter,changeCoins,applyDamage,adjustResources,resourceBlock,withSkillModifier,experienceForOutcome,gainSkillXp,type Character,type SkillId,type ResourceChanges} from './character'
import {contextualCheck,hasCapability,type HeritageId,type CheckContext,type Capability,type DamageType} from './ancestry'
import {LEGACY_BACKGROUND,ORIGIN_DATA,backgroundCheck,type Background,type ProfessionId,type OriginId} from './background'
import {traitCheck,timeContext,adjustedTravelTime,adjustedCosts,adjustedRecovery,adjustedPrice,type TraitId,type TraitContext,type Activity} from './traits'
import {applyDeed,rewardUsed,religiousCheck,convertFaith,DEITIES,DEED_LABELS,type Deed,type FaithId} from './religion'
import {signCheck,SIGNS,type SignId} from './constellation'
import {createWorld,changeWorld,matchesWorld,type World,type WorldCondition,type WorldEffect,type Npc} from './world'
import {newInventory,openCache,takeLoot,equip,removeItem,trade,useItem,addItem,ITEMS,CONTAINERS,type Inventory,type ContainerId,type ShopId} from './inventory'
import {createBattle,battleAction,type Combat,type CombatAction} from '../tactical/combat'
export const SAVE_VERSION = 14
export const SCENE_IDS=['crossroads','shelter','ridge','village','steward','inn','smithy','eastRoad','tollhouse','keeper','store','holding','hearing','courtyard','infirmary','supply','sluice','watchtower','woodland','archiveTrail','archiveEntry','archiveTrap','archiveHall','archiveTunnel','archiveDoor','archiveVault','archiveSecret'] as const
export type SceneId=typeof SCENE_IDS[number]
export interface RollRecord {
  readonly actionId:string;readonly actor:string;readonly minute:number;readonly check:CheckResult
}
export interface Session {
  version: typeof SAVE_VERSION
  name: string
  minute: number
  scene: SceneId
  journal: string[]
  rolls: readonly RollRecord[]
  character: Character
  world:World
  inventory:Inventory
  combat?:Combat
}
export interface Consequence {grantItem?:string;consumeItem?:string;world?:WorldEffect;destination:SceneId;entry:string;effects?:ResourceChanges;deed?:Deed;damage?:{type:DamageType;amount:number}}
export interface Action extends Consequence {
  requiresItem?:string;from?:SceneId; condition?:WorldCondition; label:string; minutes:number; resources?:ResourceChanges;requires?:Capability;requiresProfession?:ProfessionId;requiresOrigin?:OriginId;coinCost?:number;activities?:readonly Activity[];requiresFaith?:boolean;dailyPrayer?:boolean;
  check?:{npc?:Npc;id:string;request:CheckRequest;skillId?:SkillId;contexts?:readonly CheckContext[];traitContexts?:readonly TraitContext[];outcomes:Record<Outcome,Consequence>}
}
export function newSession(name: string,heritage:HeritageId='unbound',background:Background=LEGACY_BACKGROUND,traits:readonly TraitId[]=[],deity:FaithId='none',sign:SignId='none',start:'origin'|'prologue'='origin'): Session {
  const trimmed = name.trim()
  if (!trimmed || trimmed.length > 48) throw new Error('Enter a name between 1 and 48 characters.')
  const character=createCharacter(heritage,background,traits,deity,sign)
  const origin=ORIGIN_DATA[background.origin]
  return {version:SAVE_VERSION,name:trimmed,minute:480,scene:start==='prologue'?'holding':origin.scene,journal:[start==='prologue'?'You have been detained at a frontier garrison while your travel papers are checked.':origin.intro],rolls:[],character,world:createWorld(),inventory:newInventory(background)}
}
export function isAvailable(session:Session,action:Action):boolean {
  return !session.combat&&(!action.requiresItem||!!session.inventory.items[action.requiresItem])&&(!action.from||session.scene===action.from)&&matchesWorld(session.world,action.condition)&&(!action.requiresFaith||session.character.faith.deity!=='none')&&(!action.requiresProfession||session.character.background.profession===action.requiresProfession)&&(!action.requiresOrigin||session.character.background.origin===action.requiresOrigin)&&(!action.requires||hasCapability(session.character.heritage,action.requires))&&(!action.check||!session.rolls.some(r=>r.actionId===action.check?.id))
}
export function actionCosts(session:Session,action:Action){
  const traits=session.character.traits
  return {minutes:adjustedTravelTime(traits,action.minutes,action.activities),resources:adjustedCosts(traits,action.resources),coins:adjustedPrice(traits,action.coinCost??0)}
}
export function blockedReason(session:Session,action:Action):string|undefined {
  if(!isAvailable(session,action))return 'This opportunity is unavailable.'
  if(action.dailyPrayer&&rewardUsed(session.character.faith,'prayer',session.minute+actionCosts(session,action).minutes))return 'Already prayed today.'
  const costs=actionCosts(session,action)
  if(costs.coins>session.character.coins)return 'Not enough coin.'
  if(action.grantItem){try{addItem(session.inventory,action.grantItem,session.character.traits)}catch{return 'Not enough carrying capacity.'}}
  const resource=resourceBlock(session.character,costs.resources)
  return resource?`Not enough ${resource}.`:undefined
}
function resolveDeed(character:Character,deed:Deed|undefined,minute:number,entry:string){
  if(!deed)return {character,entry}
  const faith=applyDeed(character.faith,deed,minute,character.traits)
  const change=faith.favor-character.faith.favor
  return {character:{...character,faith},entry:change===0?entry:`${entry} (${DEED_LABELS[deed]}: favor ${change>0?'+':''}${change}.)`}
}
export function changeFaith(session:Session,deity:FaithId):Session{
 if(session.scene!=='shelter')throw Error('A wayside shrine is required.')
 const faith=convertFaith(session.character.faith,deity,session.minute)
 return {...session,character:{...session.character,faith},journal:[...session.journal,deity==='none'?'You renounce your former devotion.':`You embrace the path of ${DEITIES[deity].name}.`]}
}
export function useCelestialPower(session:Session):Session{
 const character=activateCelestial(session.character,session.minute)
 const sign=character.celestial.sign
 if(sign==='none')throw Error('No constellation.')
 return {...session,character,journal:[...session.journal,`You invoke ${SIGNS[sign].power.name}.`]}
}
export function changeConstellation(session:Session,sign:SignId):Session{
 if(session.scene!=='ridge')throw Error('A standing marker is required.')
 const character=attuneCharacter(session.character,sign,session.minute)
 return {...session,character,journal:[...session.journal,sign==='none'?'You release your stellar attunement.':`You attune to ${SIGNS[sign].name}.`]}
}
function prepareStoryCheck(session:Session,check:NonNullable<Action['check']>,character:Character){
 const base=check.npc?{...check.request,modifiers:[...check.request.modifiers,{label:'NPC trust',value:session.world.trust[check.npc]}]}:check.request
 const request=check.skillId?withSkillModifier(character,check.skillId,base):base
 const identityRequest=backgroundCheck(character.background,contextualCheck(character.heritage,request,check.contexts),check.contexts)
 const contexts=[...check.contexts??[],...check.traitContexts??[],timeContext(session.minute),'solo'] as const
 return signCheck(character.celestial,religiousCheck(character.faith,traitCheck(character.traits,identityRequest,contexts),contexts),contexts,session.minute)
}
export function storyCheckPreview(session:Session,action:Action){
 if(!action.check||!isAvailable(session,action)||blockedReason(session,action))return null
 const costs=actionCosts(session,action),character=adjustResources(changeCoins(session.character,-costs.coins),costs.resources)
 const {request}=prepareStoryCheck(session,action.check,character),odds=probabilities(request)
 return {request,bonus:modifierTotal(request.modifiers),success:odds.success+odds['critical-success'],partial:odds.partial}
}
export function applyAction(session: Session, action: Action,source?:RandomSource): Session {
  if (!Number.isSafeInteger(action.minutes) || action.minutes < 0 || !Number.isSafeInteger(session.minute + action.minutes)) throw new Error('Invalid time cost.')
  const costs=actionCosts(session,action)
  const blocked=blockedReason(session,action)
  if(blocked)throw new Error(blocked)
  const cost=costs.coins
  if(!Number.isSafeInteger(action.coinCost??0)||(action.coinCost??0)<0||!Number.isSafeInteger(cost)||cost<0)throw Error('Invalid coin cost.')
  let character=adjustResources(changeCoins(session.character,-cost),costs.resources)
  const minute=session.minute+costs.minutes
  let inventory=session.inventory
  if(action.grantItem)inventory=addItem(inventory,action.grantItem,character.traits)
  if(action.consumeItem)inventory=removeItem(inventory,action.consumeItem)
  if(action.check){
    const skill=action.check.skillId
    const stellar=prepareStoryCheck(session,action.check,character)
    const check=performCheck(stellar.request,source)
    character={...character,celestial:stellar.celestial}
    const consequence=action.check.outcomes[check.outcome]
    if(skill)character=gainSkillXp(character,skill,experienceForOutcome(check.outcome))
    character=adjustResources(character,adjustedRecovery(character.traits,consequence.effects,action.activities))
    if(consequence.damage)character=applyDamage(character,consequence.damage.type,consequence.damage.amount)
    const resolved=resolveDeed(character,consequence.deed??action.deed,minute,consequence.entry)
    const first=changeWorld(session.world,action.world),next=changeWorld(first.world,consequence.world)
    if(consequence.destination==='village')next.world=changeWorld(next.world,{flags:['reachedVillage']}).world
    if(consequence.grantItem)inventory=addItem(inventory,consequence.grantItem,character.traits)
    if(consequence.consumeItem)inventory=removeItem(inventory,consequence.consumeItem)
    return {...session,inventory,world:next.world,character:changeCoins(resolved.character,first.reward+next.reward),scene:consequence.destination,minute,journal:[...session.journal,resolved.entry],rolls:[...session.rolls,{actor:session.name,actionId:action.check.id,minute,check}]}
  }
  character=adjustResources(character,adjustedRecovery(character.traits,action.effects,action.activities))
  if(action.damage)character=applyDamage(character,action.damage.type,action.damage.amount)
  const resolved=resolveDeed(character,action.deed,minute,action.entry)
  const next=changeWorld(session.world,action.world)
  if(action.destination==='village')next.world=changeWorld(next.world,{flags:['reachedVillage']}).world
  return {...session,inventory,world:next.world,character:changeCoins(resolved.character,next.reward),scene:action.destination,minute,journal:[...session.journal,resolved.entry]}
}
export function clock(minute: number): string {
  const day = Math.floor(minute/1440)+1
  return `Day ${day} · ${String(Math.floor(minute%1440/60)).padStart(2,'0')}:${String(minute%60).padStart(2,'0')}`
}

export type InventoryAction={kind:'search';container:ContainerId}|{kind:'take';container:ContainerId;item:string}|{kind:'equip'|'discard'|'use';item:string}|{kind:'buy'|'sell';shop:ShopId;item:string}
export function containerAvailable(s:Session,id:ContainerId){return CONTAINERS[id].scene===s.scene&&(id!=='archiveHall'||s.world.flags.some(f=>f==='archiveGuardParley'||f==='archiveGuardDefeated'))}
export function inventoryAction(s:Session,a:InventoryAction,source?:RandomSource):Session{
 if(s.combat)throw Error('Finish combat first.')
 let inventory=s.inventory,character=s.character,entry:string
 if(a.kind==='search'||a.kind==='take'){
  if(!containerAvailable(s,a.container))throw Error('Container is not here.')
  if(a.kind==='search'){inventory=openCache(inventory,a.container,character.traits,source);entry='You search '+CONTAINERS[a.container].label+'.'}
  else{inventory=takeLoot(inventory,a.container,a.item,character.traits);entry='You take '+a.item+'.'}
 }else if(a.kind==='buy'||a.kind==='sell'){
  if(s.scene!==a.shop)throw Error('The merchant is not here.')
  const result=trade(inventory,character,a.shop,a.item,a.kind==='buy');inventory=result.inventory;character=result.character;entry=(a.kind==='buy'?'Bought ':'Sold ')+a.item+' for '+result.price+' coins.'
 }else if(a.kind==='equip'){inventory=equip(inventory,a.item);entry='Changed equipment: '+a.item+'.'}
 else if(a.kind==='discard'){if(ITEMS[a.item]?.quest)throw Error('Quest items cannot be discarded.');inventory=removeItem(inventory,a.item);entry='Discarded '+a.item+'.'}
 else{const result=useItem(inventory,character,a.item);inventory=result.inventory;character=result.character;entry='Used '+a.item+'.'}
 return {...s,inventory,character,journal:[...s.journal,entry],minute:s.minute+(a.kind==='search'?5:1)}
}

export function canStartEncounter(s:Session){return !s.combat&&s.character.resources.health.current>0&&(s.scene==='courtyard'&&!s.world.flags.some(f=>f==='skirmishWon'||f==='skirmishRetreated')||s.scene==='archiveHall'&&!s.world.flags.some(f=>f==='archiveGuardParley'||f==='archiveGuardSneak'||f==='archiveGuardDefeated'||f==='archiveGuardRetreated')||s.scene==='archiveVault'&&!s.world.flags.some(f=>f==='wardenDormant'||f==='wardenDefeated'||f==='wardenRetreated'||f==='archiveRecovered'))}
export function startEncounter(s:Session,source?:RandomSource):Session{
 if(!canStartEncounter(s))throw Error('Encounter unavailable.')
 const result=createBattle(s.character,s.inventory,s.name,s.scene==='archiveVault'?'sanctum':s.scene==='archiveHall'?'ruin':'yard',source,s.minute)
 return {...s,...result,journal:[...s.journal,s.scene==='archiveVault'?'You challenge the bronze sentinel and its relay automaton.':s.scene==='archiveHall'?'You join a village scout to confront the archive scavengers.':'You stand with the evacuation guard against two raiders.']}
}
export function playCombat(s:Session,a:CombatAction,source?:RandomSource):Session{
 if(!s.combat)throw Error('No encounter.')
 const result=battleAction({combat:s.combat,character:s.character,inventory:s.inventory},a,source,s.minute)
 return {...s,...result}
}
export function finishEncounter(s:Session):Session{
 if(!s.combat||!['won','retreated'].includes(s.combat.status))throw Error('Encounter is not complete.')
 const {combat,...rest}=s,won=combat.status==='won'
 const archive=s.scene==='archiveHall',sanctum=s.scene==='archiveVault'
 const world=changeWorld(s.world,{flags:[sanctum?(won?'wardenDefeated':'wardenRetreated'):archive?(won?'archiveGuardDefeated':'archiveGuardRetreated'):(won?'skirmishWon':'skirmishRetreated')],trust:won?(sanctum||archive?{ilen:1}:{elric:1}):undefined}).world
 return {...rest,world,minute:s.minute+Math.max(1,combat.round),journal:[...s.journal,...combat.log.map(l=>l.text+(l.check?' · D20 '+l.check.kept+' = '+l.check.total+' vs DC '+l.check.request.dc:'')+(l.damageFace!==undefined?' · D6 '+l.damageFace:'')),sanctum?(won?'The bronze sentinel is destroyed. The seal is accessible.':'You withdraw from the sentinel. Its pressure valve is still accessible.'):archive?(won?'The archive scavengers are defeated. The inner door is accessible.':'You withdrew from the archive scavengers. The service tunnel remains open.'):(won?'You defended the evacuation and defeated the raiders.':'You withdrew from the raiders.')]}
}
