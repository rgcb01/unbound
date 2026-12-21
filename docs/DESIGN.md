# Design pillars and roadmap

- Player-defined identity and ambitions; no forced class, role or destiny.
- A narrative sandbox rather than a linear visual novel. Contextual options complement reusable world actions.
- Visible, auditable dice for player, companions and opponents. Failure changes the situation instead of automatically ending the story.
- Text-led exploration, conversation, trade, crafting and daily life.
- Turn-based, 2.5D miniature combat with movement, terrain, line of sight and tactical decisions.
- Character and world states are shared; narrative and tactical interfaces never independently calculate authoritative outcomes.
- Original campaign content and visuals; fantasy RPG references guide the mechanics rather than reproducing existing levels, quests or assets.
- Desktop-first minimal presentation; accessible controls and a permanent isolated lab.

## Architecture
`engine/` owns serializable state and pure transitions. `content/` stores declarative scene definitions. `storage/` owns versioned save validation. `ui/` renders state and dispatches actions. `tactical/` will contain the Three.js presentation. New mechanics require focused unit tests, and each milestone must leave a playable slice or isolated lab.

## Roadmap
- M0: repository, build, menu, save, session lab and CI.
- M1: deterministic injectable dice, D20 checks, modifiers, advantage and immutable roll log.
- M2–M7: skills, resources, ancestries, origins, professions, traits, religion and star signs.
- M8: playable narrative village, NPC dialogue, quest states, branching resolutions and consequences.
- M8.1: branching original prologue (default start), alternate origin start, persistent escape and rescue consequences.
- M9: inventory, equipment, weight, loot and trade.
- M10: 2.5D orthographic board, miniatures, movement and terrain.
- M11: turn-based combat, visible checks, enemy AI, basic magic and encounter integration.
- M12: first complete adventure with exploration, dialogue, combat alternatives, loot and return.
- Later: personal ambitions, generalized action targets, survival, companions, economy, justice, factions, crafting, properties, campaign authoring and optional AI intent interpretation.

Traits can confer benefits and costs (e.g. extra carrying capacity in exchange for lower random loot); authored rewards and actual carried equipment are distinct from random loot. Religion has theological principles, favor, practices and restrictions. Personal ambitions can evolve without ending the campaign.

## M0 acceptance
- Clean production build and tests.
- New journey validates a name; choices advance time and append journal entries.
- Continue restores a valid local save; invalid or incompatible saves are reported.
- Lab uses separate in-memory state and does not change the saved journey.
- Deployment is contingent on GitHub Pages being configured.

## M1 dice policy
- D4, D6, D8, D10, D12, D20 and D100 pools, named signed modifiers, bounds and injectable randomness. The default source uses cryptographically random integers with rejection sampling; tests inject exact faces.
- D20 checks roll once normally, twice with advantage/disadvantage retaining the higher/lower result. Natural 20 and natural 1 on the retained die override the target as critical success and critical failure. This is an initial Unbound rule, subject to balancing.
- Ordinary success requires total >= DC. Partial success is opt-in per check and only applies to ordinary misses by one or two; the scene must define a consequence for each outcome.
- Probability preview enumerates every equally likely face combination, including criticals. The story uses the same resolver as the laboratory.
- Checks record actor, action ID, in-world time, request, rolled faces, retained die, named modifiers, total and outcome. A resolved one-time narrative opportunity is unavailable thereafter. Existing v1 saves migrate to v2 with an empty roll log.
- M1 uses provisional situational modifiers; character skills and advancement arrive in M2. No 3D dice animation yet.

## M2 character and progression policy
- 18 skill families across martial, magical and roguish activities. Start rank 15, maximum 100; the modifier is floor((rank − 15)/10). Tier labels are Novice, Apprentice, Adept, Expert and Master. No class lock.
- Successful actions train their associated skill. Critical success earns 25 XP, success 15, partial success 10, and failure 5. Costs to the next rank are 20 + current rank; overflow carries through ranks and max-rank XP is discarded.
- Each rank gained contributes one character level progress point. Level L advances at 4 + L points and grants an unspent resource increase. Allocate +10 maximum and current health, stamina or magicka. Resources start at 100, clamp to their bounds, and insufficient action costs block decisions without spending time.
- Narrative checks append a named skill modifier to the existing audit log. A tracking opportunity trains Sneak; a lock inspection trains Lockpicking. Walking uphill consumes stamina, resting recovers resources and the critical tracking failure causes a small health loss.
- Version 3 saves preserve character state and migrate M0/M1 data without losing old journal/roll records. Older saves start with the neutral character profile; historical checks are not retroactively awarded XP.
- The laboratory is a milestone acceptance criterion: every new mechanic adds a dedicated, isolated test area or scenario. The character laboratory can exercise any skill, run checks, accelerate training, allocate level rewards and stress resource boundaries. Session and dice labs remain available.
- All progression numbers are provisional. Racial bonuses, perk trees, combat, death and survival will be integrated separately.

## M3 ancestry policy
- Ten original fantasy lineage profiles, grounded in familiar RPG archetypes: High Elf, Wood Elf, Dark Elf, Marshkin, Spellborn, Heartlander, Catfolk, Northerner, Orc, Duneborn. The setting is independent; these are not reproduced proprietary character designs or original-game stat tables.
- Each starts with one +10 skill and two +5 skill affinities. Character advancement counts only ranks earned above this ancestry baseline, never the initial bonuses. Some profiles have +20 maximum/current resources. Characters remain classless.
- Contextual affinity adds +2 once to matching checks. Typed damage resistance operates as ceil(raw × (100 − resistance)/100) and applies only to its matching type. Capabilities enable compatible actions; no species automatically succeeds at a roll.
- Sample narrative: amphibious shortcut, low-light survey, wilderness check, and cold exposure. Ancestry effects share the same engine and persist with the character. No combat or disease system yet.
- Version 4 saves retain earlier progression and roll logs with a neutral legacy heritage rather than imposing a retroactive ancestry.
- Ancestry lab compares identical skill/context checks and typed damage results for all ten profiles, also allowing isolated rolls and damage application. Existing narrative, dice and character labs stay intact.

## M4 background policy
- 12 origins, eight regions of origin, 14 prior professions plus Untrained. Each axis is independent of ancestry and future progression. A neutral legacy identity is retained for older saves.
- Origin sets starting narrative situation, coins, starter possessions and one +5 skill affinity. Profession starts one skill +10 and another +5; it also provides starter possessions and contextual expertise. Region provides +1 familiarity for matching contexts; profession provides +1 expertise; both stack with relevant ancestry bonuses. All initial skill ranks are baselines rather than earned level advances.
- All combinations are valid; no profession or religion is permanently locked. The scene preview uses three existing original locations differentiated by origin. The purse is spendable; an honesty box consumes two coins for warmth/recovery. Starter possessions are an identity manifest, not yet an equipable or tradable inventory (M9).
- Example origin/profession actions: caravan memories, a scholar's inscription and a smith's hinge inspection. They supplement universal actions rather than restrict the entire story. The full world map, regional culture systems and professions' daily job simulation are later milestones.
- Version 5 saves retain older ancestry and trained ranks while assigning a neutral background and zero coins; no retroactive rank inflation.
- Background laboratory allows two independent full profiles under the same ancestry, skill and context; compare initial location, kit, purse, actions, probabilities, and actual rolls. Prior laboratories remain available. Tests enumerate all 14,400 possible ancestry/background combinations.

## M5 trait policy
- Fifteen optional traits, zero to three per new character. Each includes a benefit and a drawback, and incompatible choices are rejected by the engine and UI. No trait is assigned retroactively to an older save.
- Percentage modifiers add percentage points to a 100% baseline, then apply once. Resource bonuses modify the initial maximum/current pool without counting as level increases. Skill XP uses the combined group and per-skill percentage, rounds down, and grants at least one point for positive base XP.
- Narrative checks add named trait modifiers for appropriate context and in-world time (06:00–17:59 daylight; currently the protagonist is alone). Travel time, stamina costs, paid action prices and rest recovery use the same effective values in preview and resolution. Stamina costs round up, time/prices round to nearest with positive minima, rest healing rounds down. Mercy check added to the shelter.
- Porter is +50% capacity and −25% relative random loot chance (e.g. 60% becomes 45%); authored rewards and actually equipped enemy loot are unchanged. Capacity/loot, nutrition, potions, tactical movement/physical damage, and religious favor expose calculated modifiers and laboratory previews but await their inventory, survival, combat, magic or religion consumers. They are not simulated world systems yet.
- Fortunate currently uses +1 checks/+15% purchase prices, rather than a reroll; story attempts remain non-repeatable.
- Version 6 saves retain M0–M4 data with an empty trait selection. New saves validate all conflicts and resource baselines.
- Trait laboratory compares two otherwise identical characters with zero versus selected traits, displays exact chances, actual resource/XP/travel/price outputs, deferred derived stats, and roll results. All prior laboratories stay available.

## M6 religion policy
- Original pantheon of fifteen deities: nine of the Ninefold Covenant and six Old Powers. Optional nonreligious path, no race/class restriction. Deities have distinct domains, approved and forbidden deeds, and contextual blessings.
- Starting favor 20, range 0–100. Prayer +5, approved deed +8, forbidden deed −15. Positive rewards are limited to once per deed per in-world day; repeated transgressions still lose favor. Neutral deeds do not change favor. Devout adds +25% gain/+50% loss, rounded to the nearest integer.
- Conditional check blessings are inactive under 50 favor, +1 at 50–74 and +2 at 75–100, only for a matching context. Named modifiers are included in the authoritative roll log. A favor loss can immediately remove the blessing.
- Wayside shrine supports daily prayer, paid alms, renunciation and conversion, plus a deliberate irreverent choice. A change of faith is permitted once per in-world day at the shrine; the new path starts at 10 favor (or 0 with none), history resets. Daily prayer uses the action completion day; prayer options show the daily lock. Travel, successful bandage, study and craft actions trigger their corresponding deeds. No passive decay or religious questlines yet.
- Version 7 saves retain previous progress with a neutral faith and preserve new favor, rewarded days, conversion cooldown and last 30 devotion records. No retroactive benefits.
- Religion laboratory compares all deities by deed, tests actual devotion, time advancement, conversion, Devout modifiers and blessing checks. Existing trait laboratory marks favor modifiers as live, all prior labs remain available.

## M7 constellation policy
- Thirteen original star signs: three guardians, nine wandering stars and one veiled star. A character may choose one at creation or no sign. Independent of faith, class and ancestry.
- All signs have a contextual +1 passive affinity; some grant +10 health/stamina or +20 magicka as starting resource baselines, not level gains. Resource maxima stack with ancestry and traits.
- Daily powers are immediate bounded restoration or a charged bonus (+2 or +3) to the next matching check before the in-world day ends. The charge is consumed by the first eligible check regardless of result and is recorded as a named modifier. A check uses the day at action start; mismatched checks do not consume the charge. Restoration refuses activation when all relevant resources are full.
- A ridge standing marker permits one attunement change per day, including renunciation. Changing clears any charge and preserves the last power-use day across signs. Current resources are clamped to the new maxima; increasing maxima never heals. Prior earned increases are retained.
- Save schema 8 preserves M0–M6 state with neutral celestial attunement and persists usage, charges and change cooldowns. The constellation laboratory compares all 13 profiles and simulates damage/resource spending, power activation, checks, day advancement and attunement without altering the journey.


## M8 narrative policy
- Riverwood is an original village with eight new connected scenes and five named NPCs. Its grain contract supports persuasion, a paid toll, stealth, evidence, latch repair or intimidation. No class is required. The village can be explored before accepting the quest.
- World flags change available options, NPC trust is bounded from −3 to +3 and contributes a named modifier to social checks, and each one-time check is recorded. Failure leaves alternative routes open. A completed contract awards 20 coins once; price traits affect paid services, not authored rewards.
- Version 9 saves migrate older worlds with neutral quest state. The adventure lab uses real transitions and fixed or random dice, including failure and claim-ready presets. Combat and item inventory remain future milestones.


## M8.1 prologue
- An original frontier detention and flood emergency opens new journeys by default. Select Free start to retain the origin-specific opening. Existing saves retain their location and progress.
- Eight original scenes provide interrogation, unlocking restraints, rescue, evacuation, a supply room, water/road/tower routes and a safe fallback. Speech checks use trust, professions offer contextual routes, and amphibious characters can take an underwater exit. Failed checks may damage health or reduce trust but do not block all exits.
- The prologue leads to the existing village, crossroads or shelter. Flags retain cleared papers, rescue, access, and exit decisions. Supplies and keys are provisional narrative state; inventory and actual combat come in M9–M11.
- Save schema 10 adds prologue NPC trust while preserving older world state. Prologue lab has four reproducible presets and fixed or random dice.


## M9 inventory
- All origin and profession starter possessions map to a shared item catalog. Four equipment slots, explicit two-handed conflict, and a 30 kg base capacity with trait modifiers. Equipment damage/armor are data for the upcoming tactical engine, not active combat yet.
- Search once per container; D100 is retained with its chance and remaining contents. Fixed loot is guaranteed; random additions use actual Porter probability. Taking transfers one item, is limited by weight, and never duplicates loot. Containers in the garrison supply room and ridge remain persistent.
- Smithy and inn have finite stock. Purchase uses trait-adjusted price, sale uses half base price rounded down (minimum 1). Trade is atomic, consumes or grants coins, and updates merchant stock. Selling/discarding the last equipped item unequips it. Discard permanently removes items in this first implementation.
- Healing draught and bandages consume one item, clamp health, and refuse use at full health. Apothecary modifies draught potency. Food, ammo consumption, armor mitigation and weapon damage await survival/combat.
- Save schema 11 creates inventory from background for legacy saves; current inventories, merchant stocks, cache rolls and equipment are validated. Inventory lab supports fixed/random loot and Porter, merchant and recovery scenarios.


## M10 tactical board
- Three original 10 × 8 boards: garrison yard, collapsed passage, river clearing. Terrain types define collision, point cost, elevation, visibility and cover. Units occupy distinct cells; no overlap or diagonal movement. Dijkstra generates weighted shortest paths and the same function authorizes movement.
- Five movement points per round, six for Acrobat (+20%); mud and rubble cost 2; ascent costs an additional point. A new sandbox round restores movement. Opponents are stationary placeholders until the combat system arrives.
- Isometric Three.js orthographic camera, procedural tabletop miniatures with faction-colored bases, selectable tiles, path and reachable highlighting, 90-degree camera rotation and zoom. Coordinate selector and top-down grid fallback support hardware without WebGL. No random action outcomes are resolved by the renderer.
- Wall cells block straight and corner-touching sight rays. Crates provide directional cover but do not fully block sight; elevation has movement effects, not yet height-based sight. Cover is preview only until M11 attack rules.
- Tactical laboratory has isolated state (no save migration), three boards, Acrobat movement toggle, reset, movement rounds and target inspector. M11 will integrate encounters into story, player/enemy turns and actual equipment damage.

 
## M11 tactical combat
- Optional courtyard defense encounter; noncombat escape paths remain. Four combatants roll D20 initiative; highest total acts first, stable ID breaks ties. Player has one action and five movement points (Acrobat six), NPCs four movement points. Ending turn resolves allies and opponents automatically, with every attack logged.
- Weapon attacks cost 5 stamina (trait-adjusted), hit with D20 vs DC 10 plus 2 for cover and 2 for bracing. Natural 1/20 retain check rules. Damage is equipped weapon base + D6 (+4 critical), modified by physical damage traits, reduced by armor and brace; ancestry physical resistance applies to player. Bare hands remain available. Bow range 6 and consumes arrows; one bundle supplies five shots. Other weapons range 1. Mage bolt range 5, cost 15 magicka, base 6 + D6; healing costs 15 MP and restores 6 + D8. Armor data is active; basic spells are universally available for this milestone (learned spell system later).
- Combat uses the same movement and line-of-sight engine as M10. NPCs route toward nearest reachable hostile adjacency and strike if able. Brace spends an action and stamina, lasts until next turn; potions and bandages use the action. No opportunity attacks or resource regeneration yet.
- Victory permits recovering defeated opponents' guaranteed equipment within carry limits; withdrawal at south edge returns to narrative and locks the encounter; defeat is terminal. No forced fight. Combat log summaries persist in the journal on exit.
- Save schema 12 persists active encounters, positions, resources, initiative, action state and loot; v11 inventory is retained. Combat lab tests weapon choices and deterministic/random dice without altering story saves.


## M12 Bleak Falls survey ruin
- An original eight-scene dungeon connected to Riverwood. Ilen offers 35 coins for a calibration seal. Independent exploration can precede the contract and the existing courier quest remains independent.
- Inspection corridor supports discovery/disarm, a slow safe crossing, or taking damage from a triggered trap. Scavenger hall permits negotiation, toll, stealth, tactical confrontation with a village scout, and a longer service bypass. Failed rolls never remove every route. The ruin tactical board is now an actual encounter; withdrawal at B6 locks the fight but leaves the bypass accessible.
- A regulating-wheel puzzle uses an environmental clue (intake → reservoir → outlet), with wrong sequences and a smithing alternative. The vault has a real protected calibration seal and a secret coffer discoverable with a check or survey sketch. Loot caches have guaranteed contents plus trait-adjusted random loot.
- Deliver the seal to the steward and collect the 35-coin reward once. Quest items cannot be sold or discarded, carrying capacity still applies, and save validation checks ownership against quest state.
- Archive lab provides seven deterministic scenarios constructed via real narrative actions; combat and inventory reuse authoritative engine transitions. Save schema 13 retains v12 inventory and active encounters.

## M12.1 First Journey — playable vertical slice
- Original route: detention and hearing → garrison evacuation → woodland → Riverwood → floodgate contract → Bleak Falls survey ruin → deliver the seal and collect payment. The disaster now motivates the contract; the steward recognizes the player's report. The village remains available as a preparation hub and independent side quest.
- Progress indicator and final route summary reflect persistent story flags, not scripted checkpoints. Rescue, supplies, escape path, negotiations, trap, puzzle, secret loot and final confrontation have separate outcomes.
- The regulating chamber now contains a bronze sentinel and relay automaton in a distinct 10 × 8 tactical encounter. Inspect the plaque and safely drain the core, disrupt the arcane relay with a check, or fight for mechanical loot. Withdrawal leaves a noncombat solution available. The seal requires neutralizing the sentinel; old recovered saves remain valid.
- First Journey laboratory loads five checkpoints from actual gameplay transitions, including a complete route with failed checks. It runs the same narrative, inventory, combat and dice engine without overwriting the player's campaign. Save schema 14 migrates v13.
- Scope: first complete original narrative adventure, not a reproduction of an existing game's opening or dungeon. Future milestones improve presentation, party recruitment, learned magic and survival.

## M12.2 — Campaign setting correction
The first journey is an original tabletop-style adventure in the Helgen / Riverwood / Bleak Falls region. The unusual storm, detention hearing, mill repairs and buried survey chamber are new incidents and encounters, not a reproduction of the original game’s opening or barrow layout. The campaign remains branching and independent of the original main quest. Existing scene IDs, NPC IDs, save schema and quest state are retained.

## M12.3 — Helgen and origins
Recognizable ancestry and regional terminology is shown at character creation while internal IDs and original dice balance remain stable. Ten regions, twelve backgrounds and fifteen professions are independent. In Helgen an original detention incident offers a background-specific approach, independent escape, and routes seeking Imperial or Stormcloak patrols. The roads toward Falkreath and Whiterun are explorable stopping points, not full settlements yet. No original game dialogue, levels or character assets are reproduced. Prologue lab includes all three escape-alignment presets.

Helgen route outcomes: distinct optional D20 aid checks (Imperial speech, Stormcloak scouting, independent foraging), one-time physical supplies and separate Riverwood arrival accounts. Rescued survivors grant a one-time thank-you. All checks permit travel on failure and none compels faction allegiance. Internal identifiers preserve existing save compatibility.

## M12.4 — Evacuation negotiation
A separate narrative standoff in Helgen supports persuasion, intimidation, stealth, coin, food barter or first aid for a healer; the original tactical encounter remains an alternative, including after failed checks. A resolved standoff locks both the tactical and dialogue alternatives. Aid to evacuees gives a distinct one-time Riverwood report. The new scene persists in saves and has isolated lab presets; no original game scene or dialogue is copied.
