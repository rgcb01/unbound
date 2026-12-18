import type {Action,Consequence,SceneId} from '../engine/session'
import type {SkillId} from '../engine/character'
import type {Scene} from './demo'
type Here='holding'|'hearing'|'courtyard'|'infirmary'|'supply'|'sluice'|'watchtower'|'woodland'
const a=(destination:SceneId,label:string,entry:string,extra:Partial<Action>={}):Action=>({destination,label,entry,minutes:5,...extra})
const walk=(destination:SceneId,label:string):Action=>a(destination,label,label,{minutes:10,activities:['travel']})
const roll=(here:Here,label:string,id:string,skillId:SkillId,dc:number,good:Consequence,bad:Consequence,extra:Partial<Action>={}):Action=>a(here,label,label,{...extra,check:{id:'prologue.'+id,skillId,...(id==='hearing'?{npc:'elric' as const,contexts:['negotiation' as const]}:{}),request:{skill:skillId,dc,mode:'normal',modifiers:[]},outcomes:{'critical-success':good,success:good,partial:bad,failure:bad,'critical-failure':bad}}})
const escape=(route:'escapedRoad'|'escapedWater'|'escapedTower',entry:string):Consequence=>({destination:'woodland',entry,world:{flags:[route]}})
const data:Record<Here,Scene>={
 holding:{title:'Helgen — holding room',text:'Imperial authorities in Helgen have detained you while checking travel papers after you entered Skyrim. An unseasonable storm pounds the shutters. Rumors of damaged roads have delayed the patrols. Across the room, a surveyor named Mara is trying to free her injured hand. Captain Elric calls the next hearing.',actions:[
 a('holding','Help Mara with her injured hand','Mara thanks you and explains that the old flood channel runs beneath the garrison.',{condition:{none:['helpedMara']},world:{flags:['helpedMara','channelKnown'],trust:{mara:2}},deed:'mercy'}),
 a('holding','Ask the guard why you were detained','The guard explains the travel restrictions and agrees to hear your account.',{condition:{none:['askedGuard']},world:{flags:['askedGuard'],trust:{elric:1}}}),
 roll('holding','Try to free yourself from the restraint','restraint','lockpicking',13,{destination:'holding',entry:'You quietly release the restraint.',world:{flags:['freedHands']}},{destination:'holding',entry:'The lock clicks loudly. The guard becomes suspicious.',world:{trust:{elric:-1}}}),
 a('hearing','Attend the hearing','You stand before Captain Elric.'),
 a('courtyard','Investigate the shaking walls','A surge of water ruptures the retaining wall. The holding-room door bursts open and you reach the yard.',{condition:{all:['freedHands']},world:{flags:['crisis']}})]},
 hearing:{title:'The hearing chamber',speaker:'Elric · frontier captain',text:'“Tell me who you are and why you crossed the frontier. The river is dangerously high, so be brief.”',actions:[
 roll('hearing','Explain your origin and ask for release','hearing','speech',12,{destination:'courtyard',entry:'Elric accepts your account and clears your papers. A sudden flood alarm interrupts the release.',world:{flags:['clearedPapers','crisis'],trust:{elric:2}}},{destination:'courtyard',entry:'Elric refuses to clear your papers. A flood alarm sounds and the guards evacuate the chamber.',world:{flags:['crisis'],trust:{elric:-1}}}),
 a('courtyard','Refuse to answer and wait','The flood siren sounds. The guards usher everyone into the courtyard.',{world:{flags:['crisis']}}),
 a('courtyard','Invoke your former military service','Elric recognizes your training and asks you to help the evacuation.',{requiresProfession:'soldier',world:{flags:['crisis','volunteered','clearedPapers'],trust:{elric:2}}}),
 a('courtyard','Offer your help with emergency preparations','Elric agrees and sends you into the courtyard as the retaining wall fails.',{world:{flags:['crisis','volunteered'],trust:{elric:1}}})]},
 courtyard:{title:'Flooded courtyard',text:'The retaining wall has failed. Water cuts through the courtyard; the main bridge is still standing, but debris gathers against it. A bell calls survivors to higher ground.',describe:w=>'The garrison is flooding. '+(w.flags.includes('clearedPapers')?'Your papers are cleared. ':'You are still a detainee. ')+(w.flags.includes('helpedMara')?'Mara’s warning about the flood channel comes to mind.':'You can search for another exit.'),actions:[
 walk('infirmary','Search the infirmary for survivors'),walk('supply','Search the supply room'),walk('watchtower','Climb to the signal tower'),
 a('sluice','Follow the maintenance channel directions','You locate the maintenance channel.',{condition:{all:['channelKnown']}}),
 roll('courtyard','Cross the unstable main bridge','bridge','lightArmor',14,escape('escapedRoad','You cross before the bridge collapses.'),{destination:'courtyard',entry:'The bridge shifts and you retreat, bruised.',damage:{type:'physical',amount:8}}),
 a('woodland','Join Elric’s organized evacuation','Elric escorts you and other survivors across the service road.',{condition:{all:['clearedPapers']},world:{flags:['escapedRoad'],trust:{elric:1}}}),
 a('woodland','Take the long maintenance road','You leave the garrison by a steep but stable maintenance road.',{minutes:40,activities:['travel'],world:{flags:['escapedRoad']}})]},
 infirmary:{title:'Flooded infirmary',speaker:'Mara · surveyor',text:'Mara and an injured worker are trapped by fallen shelving. The water is rising.',describe:w=>w.flags.includes('rescuedWorker')?'The worker is safely evacuated.':'Mara is trying to lift a fallen shelf from an injured worker.',actions:[
 roll('infirmary','Treat the worker and help them out','rescue','restoration',12,{destination:'infirmary',entry:'You stabilize the worker and help Mara lead them to safety.',world:{flags:['rescuedWorker','channelKnown'],trust:{mara:2}},deed:'mercy'},{destination:'infirmary',entry:'The injury needs more care than you can provide. Mara asks you to fetch help.',world:{flags:['channelKnown']}} ,{condition:{none:['rescuedWorker']}}),
 a('courtyard','Fetch the evacuation crew','You bring a crew to carry the injured worker out.',{minutes:25,condition:{none:['rescuedWorker']},world:{flags:['rescuedWorker','channelKnown'],trust:{mara:1}},deed:'mercy'}),
 a('infirmary','Ask about the maintenance channel','Mara describes the channel and its emergency release.',{condition:{none:['channelKnown']},world:{flags:['channelKnown'],trust:{mara:1}}}),
 walk('courtyard','Return to the courtyard')]},
 supply:{title:'Garrison supply room',text:'Wet shelves hold emergency supplies. A locked chest contains the maintenance key; a high shelf holds bandages.',actions:[
 roll('supply','Open the maintenance key chest','key','lockpicking',12,{destination:'supply',entry:'You recover the maintenance key.',world:{flags:['maintenanceKey','channelKnown']}},{destination:'supply',entry:'The lock jams, but the tower route is still open.'}),
 a('supply','Use the emergency medical supplies','You clean your wounds and rest briefly.',{condition:{none:['usedSupplies']},world:{flags:['usedSupplies']},effects:{health:20,stamina:20,magicka:10},minutes:15}),
 a('supply','Identify the maintenance key by its maker’s marks','Your smithing experience identifies the spare key hanging behind the workbench.',{requiresProfession:'smith',condition:{none:['maintenanceKey']},world:{flags:['maintenanceKey','channelKnown']}}),
 a('supply','Read the emergency evacuation map','The map marks the underground channel and tower road.',{condition:{none:['channelKnown']},world:{flags:['channelKnown']}}),
 walk('courtyard','Return to the courtyard')]},
 sluice:{title:'Maintenance channel',text:'A sluice gate blocks the route under the wall. Beyond it, a bank leads into the woods.',actions:[
 a('woodland','Unlock the service gate with the maintenance key','The key opens the dry side passage.',{condition:{all:['maintenanceKey']},world:{flags:['escapedWater']}}),
 roll('sluice','Force the jammed gate mechanism','gate','smithing',13,escape('escapedWater','You release the emergency gate and emerge beyond the wall.'),{destination:'sluice',entry:'The mechanism jams. You can return to the yard.',damage:{type:'physical',amount:5}}),
 a('woodland','Swim through the submerged inspection passage','You follow the passage to the riverbank.',{requires:'waterBreathing',world:{flags:['escapedWater']},resources:{stamina:-10}}),
 walk('courtyard','Return to the courtyard')]},
 watchtower:{title:'Signal tower',text:'From the tower you see a narrow ridge path away from the flood. The signal beacon is unlit.',actions:[
 a('watchtower','Light the emergency beacon','Your signal guides the evacuation crew. Elric notices the help.',{condition:{none:['litBeacon']},world:{flags:['litBeacon'],trust:{elric:1}},deed:'mercy'}),
 roll('watchtower','Descend the ridge path','ridge','sneak',12,escape('escapedTower','You follow the narrow ridge to the woodland.'),{destination:'watchtower',entry:'Loose rock forces you back. The maintenance road remains open.',damage:{type:'physical',amount:5}}),
 walk('courtyard','Return to the courtyard')]},
 woodland:{title:'Helgen — the woodland road',text:'The storm is lifting. The road through the pine forest leads toward Riverwood in the Whiterun hold; another route winds toward Falkreath. From the ridge you can see smoke rising over the river.',describe:w=>'You are free. '+(w.flags.includes('clearedPapers')?'Your travel papers were cleared. ':'The hearing never cleared your travel papers. ')+(w.flags.includes('rescuedWorker')?'The worker survived with your help. ':' ')+(w.flags.includes('litBeacon')?'The beacon guided the rescue effort.':''),actions:[
 a('woodland','Search the stranded supply pack','You recover a dry healing draught from a stranded pack.',{condition:{none:['roadSupplies']},world:{flags:['roadSupplies']},grantItem:'Healing draught'}),
 walk('village','Follow the river to Riverwood'),walk('crossroads','Travel independently to the old crossroads'),walk('shelter','Find shelter and recover')]}
}
export const prologueScenes=Object.fromEntries(Object.entries(data).map(([id,s])=>[id,{...s,actions:s.actions.map(x=>({...x,from:id as Here}))}])) as Record<Here,Scene>
