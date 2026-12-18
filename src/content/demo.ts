import type { Action, SceneId } from '../engine/session'
export interface Scene { title:string; text:string; actions:Action[] }
export const scenes: Record<SceneId,Scene> = {
  crossroads:{title:'The old crossroads',text:'A cold wind sweeps through the pines. The road divides beside a weathered milestone. A lantern glows in a distant shelter, and a narrow trail climbs towards the ridge.',actions:[
    {label:'Follow the lantern towards the shelter.',destination:'shelter',minutes:15,entry:'You followed the lantern to an empty shelter.'},
    {label:'Climb the ridge to survey the valley.',destination:'ridge',minutes:25,entry:'You climbed the ridge and surveyed the valley.'},
    {label:'Wait and listen to the forest.',destination:'crossroads',minutes:5,entry:'You waited. The wind moved through the trees.'}]},
  shelter:{title:'The wayside shelter',text:'An empty stone shelter stands beside the road. A dry bench offers a moment of respite. No one appears to be here.',actions:[
    {label:'Rest on the bench.',destination:'shelter',minutes:30,entry:'You rested for half an hour.'},
    {label:'Return to the crossroads.',destination:'crossroads',minutes:15,entry:'You returned to the crossroads.'}]},
  ridge:{title:'The overlooking ridge',text:'The valley opens beneath you. A river winds between distant hills. For now, the path ends among loose stones.',actions:[
    {label:'Take a moment to observe the landscape.',destination:'ridge',minutes:10,entry:'You paused to observe the valley.'},
    {label:'Descend to the crossroads.',destination:'crossroads',minutes:25,entry:'You descended to the crossroads.'}]}
}
