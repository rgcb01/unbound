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
