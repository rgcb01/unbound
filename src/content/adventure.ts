import type {Action,Consequence,SceneId} from '../engine/session'
import type {Scene} from './demo'
import type {World,Flag,Resolution} from '../engine/world'
import type {SkillId} from '../engine/character'
type Here=Exclude<SceneId,import('./archive').ArchiveScene|'crossroads'|'shelter'|'ridge'|'holding'|'hearing'|'courtyard'|'raiderParley'|'infirmary'|'supply'|'sluice'|'watchtower'|'woodland'|'falkreathRoad'|'whiterunRoad'>
const go=(destination:SceneId,label:string,minutes=5):Action=>({destination,label,minutes,entry:label,activities:['travel']})
const act=(destination:SceneId,label:string,entry:string,extra:Partial<Action>={}):Action=>({destination,label,entry,minutes:5,...extra})
const free={resolved:false} as const
const not=(flag:Flag)=>({none:[flag],resolved:false} as const)
const finish=(destination:SceneId,resolution:Resolution,entry:string,trust=1):Consequence=>({destination,entry,world:{resolution,trust:{ren:1,voss:trust}},deed:'mercy'})
function test(here:Here,label:string,id:string,skillId:SkillId,dc:number,success:Consequence,failure:Consequence,extra:Partial<Action>={},npc?:'voss'):Action{
 return act(here,label,'You make an attempt.',{...extra,check:{id,skillId,npc,request:{skill:skillId,dc,mode:'normal',modifiers:[]},outcomes:{'critical-success':success,success,partial:failure,failure,'critical-failure':failure}}})
}
const scenesData:Record<Here,Scene>={
 village:{title:'Riverwood',text:'Riverwood lies along the White River, below the wooded slopes of the mountain. The lumber mill is quiet; villagers gather near the foreman’s door.',describe:w=>w.resolution?'The courier has returned. Life is slowly returning to the mill.':'The mill is quiet. A notice asks for help with a missing grain delivery.',actions:[
  act('village','Report what the Imperial patrol saw','You pass along the sightings reported by the Imperial soldiers. The villagers appreciate the warning.',{condition:{all:['choseImperial'],none:['arrivalAccount']},world:{flags:['arrivalAccount'],trust:{ilen:1}}}),
  act('village','Warn the villagers about the roads without naming the scouts','You warn the villagers of danger without revealing the rebel scouts’ route.',{condition:{all:['choseStormcloak'],none:['arrivalAccount']},world:{flags:['arrivalAccount'],trust:{ilen:1}}}),
  act('village','Give your own account of the escape','You describe what you saw as an independent traveler, without pledging either side.',{condition:{any:['escapedRoad','escapedTower','escapedWater'],none:['choseImperial','choseStormcloak','arrivalAccount']},world:{flags:['arrivalAccount'],trust:{ilen:1}}}),
  act('village','Accept supplies from the grateful survivors','Word of your rescue has reached Riverwood. A survivor’s family offers bandages in thanks.',{condition:{all:['rescuedWorker'],none:['rescueThanks']},grantItem:'Bandages',world:{flags:['rescueThanks'],trust:{ilen:1}}}),
  act('village','Tell the villagers how you helped the evacuation','The villagers hear how you opened a way for the evacuees. They thank you for helping them get clear of the chaos.',{condition:{any:['skirmishWon','skirmishParley','skirmishIntimidated','skirmishBypass','skirmishBarter','skirmishHealed'],none:['raidersReported']},world:{flags:['raidersReported'],trust:{ilen:1}}}),
  go('steward','Visit the mill foreman'),go('archiveTrail','Follow the old floodway trail',20),go('inn','Enter the Copper Kettle inn'),go('smithy','Visit the smithy'),go('eastRoad','Follow the east road',15),go('crossroads','Leave for the crossroads',20)]},
 steward:{title:'Mill foreman’s house',speaker:'Ilen · mill foreman',text:'“A village has to eat. Our courier Ren has not returned with the grain.”',describe:w=>w.quest==='completed'?'“You have done Riverwood a service. The mill is running again.”':w.resolution?'“Ren is safe. Come, let us settle the contract.”':w.quest==='accepted'?'“The old tollhouse is east of here. Please bring Ren home.”':'“Ren never arrived with our grain. I can offer twenty coins for a safe return.”',actions:[
  act('steward','Ask about the missing grain','Ilen offers a contract: recover the courier and grain.',{condition:{stages:['unknown']},world:{quest:'offered'}}),
  act('steward','Accept the contract','You agree to help Riverwood.',{condition:{stages:['offered']},world:{quest:'accepted',trust:{ilen:1}}}),
  act('steward','Claim the reward','Ilen pays you twenty coins. The grain is delivered.',{condition:{stages:['accepted'],resolved:true},world:{quest:'completed',trust:{ilen:2}}}),
  act('steward','Report the garrison flood','Ilen listens to your account. The recent storm has damaged Riverwood’s mill sluice. A surveyor discovered an old buried pressure chamber on the slopes near Bleak Falls Barrow; its recovered calibration seal may help the millwright repair the sluice.',{condition:{all:['crisis'],none:['reportedFlood','archiveOffered']},world:{flags:['reportedFlood','archiveOffered'],trust:{ilen:1}}}),
  act('steward','Ask about the damaged floodgate','Ilen explains that the mill sluice needs a calibration seal from a newly discovered ruin near Bleak Falls Barrow. Thirty-five coins are offered.',{condition:{none:['archiveOffered']},world:{flags:['archiveOffered']}}),
  act('steward','Accept the floodgate contract','You agree to recover the seal.',{condition:{all:['archiveOffered'],none:['archiveAccepted']},world:{flags:['archiveAccepted']}}),
  act('steward','Deliver the calibration seal','Ilen takes the seal for the engineers. The floodgate can be repaired.',{condition:{all:['archiveRecovered'],none:['archiveDelivered']},requiresItem:'Calibration seal',consumeItem:'Calibration seal',world:{flags:['archiveDelivered'],trust:{ilen:1}}}),
  act('steward','Collect the floodgate payment','Ilen pays thirty-five coins for the recovered seal.',{condition:{all:['archiveAccepted','archiveDelivered'],none:['archiveClaimed']},world:{flags:['archiveClaimed']}}),
  go('village','Return to the village square')]},
 inn:{title:'The Copper Kettle',speaker:'Bera · innkeeper',text:'“Take a seat, traveler. There is always news along the river.”',actions:[
  act('inn','Ask Bera about Ren’s delivery','Bera shows you a duplicate ledger: the toll was paid already.',{condition:not('ledger'),world:{flags:['ledger'],trust:{bera:1}}}),
  act('inn','Rent a bed and rest','You rest in a warm bed.',{coinCost:3,minutes:120,activities:['rest'],effects:{health:20,stamina:70,magicka:50}}),
  go('village','Return to the village square')]},
 smithy:{title:'Tavin’s forge',speaker:'Tavin · smith',text:'“The tollhouse is older than the bridge. Its eastern latch often jams.”',actions:[
  act('smithy','Ask how to open the old latch','Tavin explains how to free the bent latch without breaking it.',{condition:not('repairAdvice'),world:{flags:['repairAdvice'],trust:{tavin:1}}}),
  go('village','Return to the village square')]},
 eastRoad:{title:'East road',text:'Wheel ruts lead toward a low tollhouse overlooking the river.',actions:[
  test('eastRoad','Inspect the wheel ruts','road.trail','sneak',11,{destination:'eastRoad',entry:'You locate a concealed path behind the tollhouse.',world:{flags:['trail']}},{destination:'eastRoad',entry:'The trail is indistinct. You can still follow the road.'},{condition:free}),
  go('tollhouse','Approach the tollhouse',10),go('village','Return to Riverwood',15)]},
 tollhouse:{title:'The old tollhouse',text:'A barred storehouse stands behind a rickety collection booth.',describe:w=>w.resolution?'The storehouse is empty. Ren and the grain have left safely.':'A keeper watches a locked storehouse. A narrow path disappears behind the building.',actions:[
  go('keeper','Speak with the toll keeper'),
  test('tollhouse','Sneak around the back','toll.stealth','sneak',13,{destination:'store',entry:'You slip behind the booth and reach the courier.',world:{flags:['sidePassage']}},{destination:'tollhouse',entry:'The keeper hears you. You back away; other routes remain open.',world:{flags:['suspicious'],trust:{voss:-1}}},{condition:free,resources:{stamina:-5}}),
  act('store','Follow the concealed trail','You use the trail to reach the storehouse unseen.',{condition:{all:['trail'],resolved:false},world:{flags:['sidePassage']}}),
  test('tollhouse','Free the jammed latch','toll.repair','smithing',12,{destination:'store',entry:'The latch opens without damage.',world:{flags:['repairPassage']},deed:'craft'},{destination:'tollhouse',entry:'The latch jams. You can try another route.'},{condition:{all:['repairAdvice'],resolved:false}}),
  go('eastRoad','Return to the east road')]},
 keeper:{title:'Collection booth',speaker:'Voss · toll keeper',text:'“No toll, no grain. I have orders to hold the cart.”',describe:w=>w.resolution?'“The cart is gone. We have nothing more to settle.”':w.flags.includes('suspicious')?'“I heard someone behind the booth. What do you want?”':'“No toll, no grain. The courier stays until this is settled.”',actions:[
  act('keeper','Hear Voss’s side of the dispute','Voss explains that the toll register was damaged. He appreciates being heard.',{condition:not('heardKeeper'),world:{flags:['heardKeeper'],trust:{voss:1}}}),
  test('keeper','Persuade Voss to release the courier','toll.persuasion','speech',13,finish('keeper','negotiated','Voss agrees to release Ren and the grain.'),{destination:'keeper',entry:'Voss refuses your argument. Other approaches are still possible.',world:{trust:{voss:-1}}},{condition:free},'voss'),
  act('keeper','Present Bera’s ledger as evidence','Voss verifies the ledger and releases the cart.',{condition:{all:['ledger'],resolved:false},world:{resolution:'evidence',trust:{voss:1,ren:1}},deed:'mercy'}),
  act('keeper','Pay the disputed toll','You cover the disputed toll. Voss releases Ren and the grain.',{condition:free,coinCost:5,world:{resolution:'paid',trust:{voss:1,ren:1}},deed:'mercy'}),
  test('keeper','Intimidate Voss into releasing Ren','toll.intimidation','speech',16,finish('keeper','intimidated','Voss backs down, but resents your threats.',-2),{destination:'keeper',entry:'Voss refuses and distrusts you.',world:{trust:{voss:-2}}},{condition:free},'voss'),
  go('tollhouse','Step outside')]},
 store:{title:'Grain storehouse',speaker:'Ren · courier',text:'“I have been here since dawn. The village needs this grain.”',describe:w=>w.resolution?'The storehouse stands empty.':'Ren waits beside the loaded cart, ready to leave.',actions:[
  act('tollhouse','Escort Ren through the hidden passage','You guide Ren and the grain cart away along the rear track.',{condition:{all:['sidePassage'],resolved:false},world:{resolution:'stealth',trust:{ren:1,voss:-1}},deed:'mercy'}),
  act('tollhouse','Open the service gate and escort Ren home','The mended gate lets Ren and the cart leave safely.',{condition:{all:['repairPassage'],resolved:false},world:{resolution:'repair',trust:{ren:1}},deed:'mercy'}),
  go('tollhouse','Leave the storehouse without intervening')]}
}
export const adventureScenes=Object.fromEntries(Object.entries(scenesData).map(([id,s])=>[id,{...s,actions:s.actions.map(a=>({...a,from:id as Here}))}])) as Record<Here,Scene>
export const questObjective=(w:World)=>w.quest==='completed'?'Contract completed · 20 coins received':w.resolution?'Ren is safe. Return to Ilen to settle the contract.':w.quest==='accepted'?'Investigate the tollhouse and bring Ren home.':w.quest==='offered'?'Accept the contract or investigate independently.':'Explore Riverwood and speak with its residents.'
