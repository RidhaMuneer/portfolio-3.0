# Ridha's World — Portfolio 3.0

A playable portfolio: a Terraria-inspired 2D RPG where every portfolio entry is
an NPC living in a pixel-art world. Walk from the spawn to the world's edge,
talk to the locals, collect their loot, and defeat the final boss.

## Stack

- **TypeScript + the Canvas API. That's it.** No game engine, no framework,
  no runtime dependencies — one `<canvas>` tag and `requestAnimationFrame`.
- Vite for dev server / bundling.
- All art is procedural: every sprite, tile and building is `fillRect` pixels
  baked into offscreen canvases at boot. All SFX are synthesized with WebAudio
  oscillators — the repo ships zero image or audio assets.

## Controls

| input | action |
| --- | --- |
| hold left-click / touch | walk toward the cursor |
| click ground | walk there |
| click an NPC (or `E` nearby) | talk |
| click a lit square on the map | fast travel |
| scroll | zoom · `space` hop · `A/D` or `←/→` walk |

## The world

- 11 NPCs = 11 portfolio entries (about, experience, projects, skills,
  education, contact), each with a themed station: the WLS office tower, a
  WebSocket antenna, a market stall, a lighthouse (the Lighthouse-score flex),
  an arcade cabinet, a pigeon post, an armory, a marble academy and the final
  mailbox.
- Day/night cycle with torch lighting, a sweeping lighthouse beam, fireflies
  and a parallax mountain backdrop.
- Terraria-style hotbar that fills with rarity-colored loot as you meet NPCs;
  progress persists in `localStorage`.
- Achievements, aura economy, boopable slimes, a capybara with an orange, a
  roof cat that reviews your résumé, tombstones for deprecated tech, a certain
  billboard about a certain game's release date, and the sacred numbers carved
  in stone somewhere mid-world.

## Project preview
![alt text](<Screenshot 2026-07-13 at 6.30.39 PM.png>) ![alt text](<Screenshot 2026-07-13 at 6.31.03 PM.png>) ![alt text](<Screenshot 2026-07-13 at 6.31.39 PM.png>)

## Run

```bash
npm install
npm run dev      # dev server
npm run build    # type-check + production build (dist/)
```

## Layout

```
src/
  content/   exhibit data + NPC personas, items, achievements, splashes
  core/      camera, input (mouse/touch/keys), WebAudio sfx, math utils
  gfx/       pixel-sprite baking (player, NPCs, items, critters), particles
  world/     world gen, chunked terrain renderer, sky/parallax, critters
  game/      player physics, NPC entities, progress/save, orchestrator
  ui/        canvas HUD (hotbar/map/toasts/boss bar), DOM dialog, title
```
