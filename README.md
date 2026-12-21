# Unbound

A single-player, desktop-first narrative sandbox RPG with tabletop-inspired tactical combat. Exploration and conversation are presented through text and contextual choices; combat will use an orthographic miniature board.

The engine is independent of any campaign setting. The first personal tabletop-inspired campaign is a new adventure set in the vicinity of Helgen, Riverwood and Bleak Falls Barrow. It uses original NPCs, story, encounters, layouts and artwork; it does not recreate the original game campaign or dungeon.

## Run locally

Requires Node.js 22.12+ or 24.

```sh
npm ci
npm run dev
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

M0 includes a working menu, a small original narrative test scene, time advancement, one versioned local save slot and a separate session laboratory. M1 adds an auditable dice engine, narrative D20 checks and a dedicated dice lab, while migrating M0 saves. M2 adds 18 skills, use-based experience, level rewards, health/stamina/magicka, skill-based narrative checks and an isolated character laboratory. M3 adds ten original fantasy ancestries, affinity and resistance rules, capability-gated actions and an isolated side-by-side ancestry laboratory. M4 adds origins, regional familiarity, professions, starting possessions and a spendable purse, plus a two-profile comparison laboratory. M5 adds fifteen optional trade-off traits, real check/resource/experience/travel/price effects and an isolated trait comparison lab. Carry, loot, survival, combat, potion and devotion outputs are rule previews pending their corresponding systems. M6 adds an original pantheon, optional religion, devotion, dogma, blessings, shrine conversion and a religion laboratory. M7 adds thirteen star signs, contextual affinities, daily powers, a standing marker and an isolated comparison laboratory. M8 adds a playable original village with a branching grain contract, persistent NPC trust, evidence, six resolutions, an actual reward and an isolated adventure laboratory. M8.1 adds an original branching frontier-garrison prologue as the default start, a free-start alternative, paper clearance, rescue and multiple escape routes with an isolated prologue laboratory. M9 adds real starter inventory, equipment slots, weight and carry limits, one-time loot caches, healing items, finite merchant stocks and an isolated inventory laboratory. M10 adds a Three.js orthographic tactical laboratory with original miniature figures, three terrain layouts, weighted movement, directional cover and line-of-sight previews. M11 adds a playable optional prologue skirmish with initiative, turn actions, player/ally/enemy attack and damage rolls, equipment, stamina, magicka, basic spells, loot, withdrawal and an isolated combat laboratory. M12 adds the Bleak Falls survey ruin, a complete optional dungeon contract with exploration, traps, noncombat routes, a reusable tactical encounter, wheel puzzle, protected quest item, secret coffer and one-time payment. M12.1 connects detention, garrison escape, village preparation, dungeon exploration, a final sentinel confrontation and the return to the mill foreman into the first playable vertical slice. The First Journey laboratory offers independent checkpoints and fixed dice for successful and failed-check routes. It is a vertical slice, not a complete RPG. Three.js is loaded separately for the tactical laboratory.

See [design and roadmap](docs/DESIGN.md). GitHub Pages deployment uses GitHub Actions; choose Settings → Pages → Source → GitHub Actions once before deploying.

M12.3 updates ancestry and regional naming, background-specific detention choices and independent travel routes after Helgen. The roads toward Falkreath and Whiterun are initial narrative locations, not complete cities.

M12.4 adds the optional Helgen evacuation standoff with six noncombat approaches, real costs, persistent outcomes, and tactical combat as an alternative. The laboratory includes both unresolved and negotiated states.
