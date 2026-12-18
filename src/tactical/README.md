# Tactical board

`board.ts` owns reusable, deterministic tactical state: grid, terrain, occupancy, movement budgets, weighted paths, line of sight and directional cover. `BoardView.tsx` is a Three.js orthographic presentation with procedural miniature figures and terrain; selection is raycast to grid coordinates. The UI never calculates a separate movement rule. A coordinate selector and DOM grid fallback allow operation without WebGL. combat.ts adds initiative, AI, attacks, equipment, spell actions and persistent encounter transitions in M11.

M12.1 adds a sanctum board and final sentinel battle with three combatants, a separate retreat cell and unique mechanical loot. The earlier courtyard and ruin encounters remain available. All encounter profiles use the same initiative, movement, attack and save rules.
