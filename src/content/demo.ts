import type { Action, SceneId } from '../engine/session'
import {archiveScenes} from './archive'
import {prologueScenes} from './prologue'
import {adventureScenes} from './adventure'
import type {World} from '../engine/world'
export interface Scene { title:string; text:string; actions:Action[]; speaker?:string;describe?:(world:World)=>string }
export const scenes: Record<SceneId,Scene> = {
  ...adventureScenes,
  ...prologueScenes,
  ...archiveScenes,
  crossroads:{title:'The old crossroads',text:'A cold wind sweeps through the pines. The road divides beside a weathered milestone. A lantern glows in a distant shelter, and a narrow trail climbs towards the ridge.',actions:[
    {label:'Follow the lantern towards the shelter.',activities:['travel'],deed:'travel',destination:'shelter',minutes:15,entry:'You followed the lantern to an empty shelter.'},
    {label:'Climb the ridge to survey the valley.',activities:['travel'],deed:'travel',destination:'ridge',minutes:25,resources:{stamina:-20},entry:'You climbed the ridge and surveyed the valley.'},
    {label:'Search the ground for signs of recent travelers.',destination:'crossroads',minutes:10,entry:'You searched the roadside.',
      check:{id:'crossroads.tracks',skillId:'sneak',contexts:['wilderness'],request:{skill:'Perception',dc:13,mode:'normal',modifiers:[{label:'Clear daylight',value:2}],allowPartial:true},outcomes:{
        'critical-success':{destination:'crossroads',entry:'You discover fresh footprints and a fallen supply tag marking the shelter.'},
        success:{destination:'crossroads',entry:'You find fresh footprints leading towards the shelter.'},
        partial:{destination:'crossroads',entry:'You find faint footprints, but cannot tell which way they lead.'},
        failure:{destination:'crossroads',entry:'The ground reveals nothing useful.'},
        'critical-failure':{destination:'crossroads',entry:'Loose earth gives way beneath your boots. You lose the trail entirely.',effects:{health:-5}}
      }}},
    {label:'Decipher the weathered inscription on the marker.',requiresProfession:'scholar',destination:'crossroads',minutes:10,entry:'You examined the old inscription.',check:{id:'crossroads.inscription',skillId:'enchanting',contexts:['arcane'],request:{skill:'Ancient inscription',dc:12,mode:'normal',modifiers:[]},outcomes:{
       'critical-success':{destination:'crossroads',entry:'You recognize the inscription and the old route it describes.',deed:'study'},
       success:{destination:'crossroads',entry:'Your studies help you decipher an old place name.',deed:'study'},
       partial:{destination:'crossroads',entry:'You recognize a few characters.'},
       failure:{destination:'crossroads',entry:'The inscription remains obscure.'},
       'critical-failure':{destination:'crossroads',entry:'Erosion defeats your attempted translation.'}
    }}},
    {label:'Recall a caravan route through this valley.',requiresOrigin:'caravan',destination:'crossroads',minutes:5,entry:'Your childhood travels return to mind: shelters like this stood along the old trade road.'},
    {label:'Swim beneath the submerged arch to the shelter.',activities:['travel'],deed:'travel',requires:'waterBreathing',destination:'shelter',minutes:5,resources:{stamina:-10},entry:'You slip beneath the submerged arch and emerge beside the shelter.'},
    {label:'Wait and listen to the forest.',destination:'crossroads',minutes:5,entry:'You waited. The wind moved through the trees.'},
    {from:'crossroads',label:'Travel to Alderbridge.',activities:['travel'],destination:'village',minutes:20,entry:'You reach Alderbridge.'}]},
  shelter:{title:'The wayside shelter',text:'An empty stone shelter stands beside the road. A dry bench offers a moment of respite. A modest shrine stands in a niche. A small honesty box beside bundles of firewood requests two coins per bundle. No one appears to be here.',actions:[
    {label:'Rest on the bench.',activities:['rest'],destination:'shelter',minutes:30,effects:{health:5,stamina:30,magicka:20},entry:'You rested for half an hour.'},
    {label:'Pray quietly at the wayside shrine.',requiresFaith:true,dailyPrayer:true,deed:'prayer',destination:'shelter',minutes:5,entry:'You offer a quiet prayer at the shrine.'},
    {label:'Speak contemptuously before the shrine.',deed:'desecrate',destination:'shelter',minutes:1,entry:'You utter a deliberate insult toward the sacred place.'},
    {label:'Pay two coins for firewood and warm yourself.',activities:['rest'],coinCost:2,destination:'shelter',minutes:10,effects:{health:10,stamina:15,magicka:10},entry:'You leave two coins in the honesty box and warm yourself by a small fire.'},
    {label:'Give a coin in alms for future travelers.',coinCost:1,deed:'alms',destination:'shelter',minutes:5,entry:'You leave a coin in the shrine’s alms bowl.'},
    {label:'Examine the damaged door hinge using your smithing knowledge.',requiresProfession:'smith',destination:'shelter',minutes:10,entry:'You study the old hinge.',check:{id:'shelter.hinge',skillId:'smithing',contexts:['smithing'],request:{skill:'Smithing',dc:12,mode:'normal',modifiers:[],allowPartial:true},outcomes:{
      'critical-success':{destination:'shelter',entry:'You identify the flaw and realign the hinge with practiced care.',deed:'craft'},
      success:{destination:'shelter',entry:'You identify the cause of the damaged hinge.',deed:'craft'},
      partial:{destination:'shelter',entry:'You understand part of the problem.'},
      failure:{destination:'shelter',entry:'The hinge is too corroded for a useful diagnosis.'},
      'critical-failure':{destination:'shelter',entry:'The hinge resists inspection; you leave it alone.'}
    }}},
    {label:'Inspect the rusted lock on an empty storage box.',destination:'shelter',minutes:15,entry:'You inspected the box.',check:{id:'shelter.lock',skillId:'lockpicking',request:{skill:'Lockpicking',dc:12,mode:'normal',modifiers:[],allowPartial:true},outcomes:{
      'critical-success':{destination:'shelter',entry:'You open the lock cleanly and study its mechanism. The box is empty.'},
      success:{destination:'shelter',entry:'The lock opens. The box is empty.'},
      partial:{destination:'shelter',entry:'The mechanism yields, but remains jammed.'},
      failure:{destination:'shelter',entry:'The rusted lock refuses to move.'},
      'critical-failure':{destination:'shelter',entry:'The rusted mechanism binds firmly.'}
    }}},
    {label:'Prepare clean bandages for the next traveler.',destination:'shelter',minutes:15,entry:'You prepare supplies.',check:{id:'shelter.bandages',skillId:'restoration',traitContexts:['mercy'],request:{skill:'Field care',dc:12,mode:'normal',modifiers:[],allowPartial:true},outcomes:{
      'critical-success':{destination:'shelter',entry:'You leave an orderly bundle of clean bandages and clear instructions.',deed:'mercy'},
      success:{destination:'shelter',entry:'You leave a small bundle of clean bandages for the next traveler.',deed:'mercy'},
      partial:{destination:'shelter',entry:'You prepare a few useful strips of cloth.',deed:'mercy'},
      failure:{destination:'shelter',entry:'The cloth is too worn to prepare safely.'},
      'critical-failure':{destination:'shelter',entry:'The old cloth tears apart. You leave it aside.'}
    }}},
    {label:'Survey the unlit recess without a lantern.',requires:'lowLightVision',destination:'shelter',minutes:5,entry:'Your eyes adjust to the dark; you notice a weathered trail marker.'},
    {label:'Return to the crossroads.',activities:['travel'],deed:'travel',destination:'crossroads',minutes:15,entry:'You returned to the crossroads.'}]},
  ridge:{title:'The overlooking ridge',text:'The valley opens beneath you. A river winds between distant hills. A weathered standing marker bears a pattern of unfamiliar stars. For now, the path ends among loose stones.',actions:[
    {label:'Test the wind on the exposed ledge.',destination:'ridge',minutes:10,entry:'The icy wind bites at your exposed skin.',damage:{type:'frost',amount:10}},
    {label:'Take a moment to observe the landscape.',destination:'ridge',minutes:10,entry:'You paused to observe the valley.'},
    {label:'Descend to the crossroads.',activities:['travel'],deed:'travel',destination:'crossroads',minutes:25,entry:'You descended to the crossroads.'}]}
}
