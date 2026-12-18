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
