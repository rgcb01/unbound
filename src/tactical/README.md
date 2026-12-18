# Tactical board

`board.ts` owns reusable, deterministic tactical state: grid, terrain, occupancy, movement budgets, weighted paths, line of sight and directional cover. `BoardView.tsx` is a Three.js orthographic presentation with procedural miniature figures and terrain; selection is raycast to grid coordinates. The UI never calculates a separate movement rule. A coordinate selector and DOM grid fallback allow operation without WebGL. Combat, AI, initiative, character gear damage and persistent encounters arrive in M11.
