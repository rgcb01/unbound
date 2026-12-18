import {useState,lazy,Suspense} from 'react'
import {JourneyProgress,JourneySummary,FirstJourneyLab} from '../features/FirstJourney'
const CombatPanel=lazy(()=>import('../features/CombatPanel').then(m=>({default:m.CombatPanel})))
const CombatLab=lazy(()=>import('../features/CombatPanel').then(m=>({default:m.CombatLab})))
const ArchiveLab=lazy(()=>import('../features/ArchiveLab').then(m=>({default:m.ArchiveLab})))
const TacticalLab=lazy(()=>import('../features/TacticalLab').then(m=>({default:m.TacticalLab})))
import {applyAction,changeFaith,changeConstellation,useCelestialPower,actionCosts,storyCheckPreview,blockedReason,clock,isAvailable,newSession,type Action,type Session} from '../engine/session'
import {InventoryLab,InventoryPanel} from '../features/InventoryPanel'
import {inventoryAction,type InventoryAction,startEncounter,canStartEncounter,playCombat,finishEncounter} from '../engine/session'
import {PrologueLab} from '../features/PrologueLab'
import {AdventureLab,QuestPanel} from '../features/AdventureLab'
import {scenes} from '../content/demo'
import {ConstellationPicker,ConstellationLab,CelestialPanel,Attunement} from '../features/ConstellationLab'
import type {SignId} from '../engine/constellation'
import {FaithPicker,ReligionLab,ShrineFaith} from '../features/ReligionLab'
import type {FaithId} from '../engine/religion'
import {TraitPicker,TraitLab} from '../features/TraitLab'
import type {TraitId} from '../engine/traits'
import {BackgroundPicker,BackgroundLab} from '../features/BackgroundLab'
import {DEFAULT_BACKGROUND,type Background} from '../engine/background'
import {AncestryPicker,AncestryLab} from '../features/AncestryLab'
import {type AncestryId} from '../engine/ancestry'
import {CharacterPanel,CharacterLab} from '../features/CharacterPanel'
import {increaseResource,type ResourceId} from '../engine/character'
import {DiceLab,CheckDisplay} from '../features/DiceLab'
import {loadSession,saveSession,type LoadResult, type SaveStore} from '../storage/save'
const browserStore:SaveStore={getItem:key=>window.localStorage.getItem(key),setItem:(key,value)=>window.localStorage.setItem(key,value),removeItem:key=>window.localStorage.removeItem(key)}
type Screen='menu'|'new'|'story'|'lab'
export function App(){
 const [screen,setScreen]=useState<Screen>('menu')
 const [stored,setStored]=useState<LoadResult>(()=>loadSession(browserStore))
 const [session,setSession]=useState<Session|null>(null)
 const [name,setName]=useState('')
 const [start,setStart]=useState<'prologue'|'origin'>('prologue')
 const [heritage,setHeritage]=useState<AncestryId>('heartlander')
 const [background,setBackground]=useState<Background>(DEFAULT_BACKGROUND)
 const [traits,setTraits]=useState<readonly TraitId[]>([])
 const [faith,setFaith]=useState<FaithId>('none')
 const [sign,setSign]=useState<SignId>('none')
 const [message,setMessage]=useState('')
 const [lab,setLab]=useState<Session>(()=>newSession('Test traveler'))
 function persist(next:Session){
   try{saveSession(browserStore,next);setStored({kind:'ok',session:next});setMessage('Saved locally.')}
   catch{setMessage('Could not save. Your current session remains open.')}
 }
 function handleInventory(a:InventoryAction){if(!session)return;try{const next=inventoryAction(session,a);setSession(next);persist(next)}catch(e){setMessage((e as Error).message)}}
 function go(next:Screen){setMessage('');setScreen(next)}
 function begin(){try{const next=newSession(name,heritage,background,traits,faith,sign,start);setSession(next);go('story');persist(next)}catch(e){setMessage(e instanceof Error?e.message:'Unable to begin.')}}
 function choose(action:Action){if(!session||blockedReason(session,action))return;const next=applyAction(session,action);setSession(next);persist(next)}
 function convert(id:FaithId){if(!session)return;const next=changeFaith(session,id);setSession(next);persist(next)}
 function invoke(){if(!session)return;const next=useCelestialPower(session);setSession(next);persist(next)}
 function attune(id:SignId){if(!session)return;const next=changeConstellation(session,id);setSession(next);persist(next)}
 function allocate(id:ResourceId){if(!session)return;const next={...session,character:increaseResource(session.character,id)};setSession(next);persist(next)}
 return <main className={'shell '+(screen==='menu'?'menu-shell':'')}>
  <header><button className="wordmark" onClick={()=>go('menu')}>UNBOUND</button><span className="version">v0.16.0 · Tactical feedback</span></header>
  {screen==='menu'&&<section className="menu"><div className="seal" aria-hidden="true">◇</div><h1>Unbound</h1><p className="subtitle">Escape the garrison. Explore the valley. Write your own story.</p><nav aria-label="Main menu">
    <button className="primary" onClick={()=>go('new')}>New journey</button>
    <button disabled={stored.kind!=='ok'} onClick={()=>{if(stored.kind==='ok'){setSession(stored.session);go('story')}}}>Continue</button>
    <button onClick={()=>go('lab')}>Laboratory</button>
  </nav>{stored.kind==='ok'&&<p className="muted">Last journey · {stored.session.name}</p>}{stored.kind==='error'&&<p role="alert">{stored.message}</p>}</section>}
  {screen==='new'&&<section className="panel narrow"><button className="back" onClick={()=>go('menu')}>← Main menu</button><h1>New journey</h1><p>Choose your identity, past and training. None of these choices locks you into a class.</p><form onSubmit={e=>{e.preventDefault();begin()}}><label htmlFor="name">Character name</label><input id="name" value={name} maxLength={48} onChange={e=>setName(e.target.value)} required autoFocus/><AncestryPicker value={heritage} onChange={setHeritage}/><BackgroundPicker prefix="creation" value={background} onChange={setBackground}/><TraitPicker value={traits} onChange={setTraits}/><FaithPicker value={faith} onChange={setFaith}/><ConstellationPicker value={sign} onChange={setSign}/>{stored.kind!=='empty'&&<p className="muted">Starting a new journey replaces the existing local save.</p>}<label htmlFor="start-mode">Starting scenario</label><select id="start-mode" value={start} onChange={e=>setStart(e.target.value as typeof start)}><option value="prologue">Unbound — frontier garrison</option><option value="origin">Free start — chosen origin</option></select><button className="primary" type="submit">Begin journey</button></form></section>}
  {screen==='story'&&session?.combat&&<section className="panel"><button className="back" onClick={()=>go('menu')}>← Main menu</button><Suspense fallback={<p>Loading encounter…</p>}><CombatPanel session={session} onAction={a=>{const next=playCombat(session,a);setSession(next);persist(next)}} onFinish={()=>{const next=finishEncounter(session);setSession(next);persist(next)}}/></Suspense></section>}
  {screen==='story'&&session&&!session.combat&&<div className="story-layout"><section className="panel story"><button className="back" onClick={()=>go('menu')}>← Main menu</button><div className="scene-mark" aria-hidden="true">✧</div><JourneyProgress session={session}/><p className="eyebrow">{clock(session.minute)}</p><h1>{scenes[session.scene].title}</h1>{scenes[session.scene].speaker&&<p className="eyebrow">{scenes[session.scene].speaker}</p>}<p className="narration">{scenes[session.scene].describe?.(session.world)??scenes[session.scene].text}</p><p className="scene-event" aria-live="polite">{session.journal.at(-1)}</p><JourneySummary session={session}/><div className="choices">{scenes[session.scene].actions.filter(a=>isAvailable(session,a)).map((a)=>{const preview=storyCheckPreview(session,a);return <button key={a.label} disabled={!!blockedReason(session,a)} onClick={()=>choose(a)}><span>{a.label}{blockedReason(session,a)&&<small className="blocked">{blockedReason(session,a)}</small>}</span><small>{a.check?`${a.check.request.skill} · DC ${a.check.request.dc} · `:''}{preview&&<span className="story-odds" title={preview.request.modifiers.map(m=>m.label+' '+(m.value>=0?'+':'')+m.value).join(' · ')}>{Math.round(preview.success*100)}% success{preview.partial>0?' · '+Math.round(preview.partial*100)+'% partial':''} · </span>}{actionCosts(session,a).minutes} min{a.coinCost?` · ${actionCosts(session,a).coins} coins`:''}{a.resources?.stamina?` · ${-(actionCosts(session,a).resources.stamina??0)} stamina`:''}</small></button>})}</div>{canStartEncounter(session)&&<button className="encounter-start" onClick={()=>{const next=startEncounter(session);setSession(next);persist(next)}}>{session.scene==='archiveVault'?'Challenge the bronze sentinel · Tactical encounter':session.scene==='archiveHall'?'Confront the scavengers with the village scout · Tactical encounter':'Defend the evacuees from raiders · Tactical encounter'}</button>}{session.scene==='shelter'&&<ShrineFaith faith={session.character.faith} minute={session.minute} onConvert={convert}/>} {session.scene==='ridge'&&<Attunement character={session.character} minute={session.minute} onAttune={attune}/>}</section><aside className="panel journal"><h2>{session.name}</h2><p className="muted">{clock(session.minute)}</p><QuestPanel session={session}/><InventoryPanel session={session} onAction={handleInventory}/><CharacterPanel character={session.character} onIncrease={allocate}/><CelestialPanel character={session.character} minute={session.minute} onActivate={invoke}/><button onClick={()=>persist(session)}>Save journey</button>{session.rolls.length>0&&<><h3>Roll history</h3>{session.rolls.slice().reverse().map(r=><CheckDisplay key={r.actionId} result={r.check}/>)}</>}<h3>Journal</h3><ol>{session.journal.slice().reverse().map((entry,i)=><li key={session.journal.length-i}>{entry}</li>)}</ol></aside></div>}
  {screen==='lab'&&<section className="panel"><button className="back" onClick={()=>go('menu')}>← Main menu</button><h1>Laboratory</h1><p>Isolated tests. Your saved journey is not affected.</p><nav className="lab-nav" aria-label="Laboratory sections"><a href="#session-lab">Session sandbox</a><a href="#dice-lab">Dice laboratory</a><a href="#character-lab">Character laboratory</a><a href="#ancestry-lab">Ancestry laboratory</a><a href="#background-lab">Background laboratory</a><a href="#trait-lab">Trait laboratory</a><a href="#religion-lab">Religion laboratory</a><a href="#constellation-lab">Constellation laboratory</a><a href="#adventure-lab">Adventure laboratory</a><a href="#prologue-lab">Prologue laboratory</a><a href="#inventory-lab">Inventory laboratory</a><a href="#tactical-lab">Tactical laboratory</a><a href="#combat-lab">Combat laboratory</a><a href="#archive-lab">Archive laboratory</a><a href="#first-journey-lab">First journey laboratory</a></nav><div className="lab-grid" id="session-lab"><article><h2>Session sandbox</h2><p className="muted">{clock(lab.minute)} · {scenes[lab.scene].title}</p><div className="choices">{scenes[lab.scene].actions.filter(a=>isAvailable(lab,a)).map(a=><button key={a.label} disabled={!!blockedReason(lab,a)} title={blockedReason(lab,a)} onClick={()=>setLab(applyAction(lab,a))}>{a.label}</button>)}</div><button onClick={()=>setLab(newSession('Test traveler'))}>Reset sandbox</button></article><article><h2>State inspector</h2><pre>{JSON.stringify(lab,null,2)}</pre></article></div><DiceLab/><CharacterLab/><AncestryLab/><BackgroundLab/><TraitLab/><ReligionLab/><ConstellationLab/><AdventureLab/><PrologueLab/><InventoryLab/><Suspense fallback={<p>Loading tactical board…</p>}><TacticalLab/><CombatLab/><ArchiveLab/></Suspense><FirstJourneyLab/></section>}
  <footer><span>Unbound · Development preview</span><span role="status">{message}</span></footer>
 </main>
}
