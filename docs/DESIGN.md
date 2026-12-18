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
- M2–M8: skills, health/stamina/magic, ancestries, origins, professions, trade-off traits, religion, birth signs, personal ambitions.
- M9–M11: inventory, equipment, loot, magic and reusable contextual actions with explicit targets and prerequisites.
- M12–M15: dialogue, NPC memory, relationships, travel, time and survival.
- M16–M19: orthographic board and miniatures, movement, turn resolution, AI, companions and encounters.
- M20–M23: economy, justice, factions, crafting and properties.
- M24–M26: original open campaign, authoring tools and optional AI intent interpretation.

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
