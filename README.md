# IRONCLAD

Playable Three.js / TypeScript prototype. All geometry and textures generated locally.

Run `npm ci` then `npm run dev`. Open the printed localhost URL in desktop Chrome. Use `npm run build` for static hosting at the domain root. With Vite on port 5173 and Chrome installed, `npm run test:browser` checks the launch sequence and flight instruments. Use Node 24 or later and `npm test` for simulation checks.

Enter launches free roam. Click the scene to capture the mouse. WASD moves, Space rises, C dives, Shift boosts, X brakes, B reverses and Z rolls. Click fires, E charges a beam, R fires a missile, Q punches, F shields and G activates suit power. Escape pauses. In photo mode use WASD and mouse, P cycles filters, O turns the suit and K saves a PNG. Progress stays in localStorage for this origin.

## Scope

The city is a compressed fictional approximation. Landmarks are primitive silhouettes. Several requested landmarks, detailed transit, pedestrians, accurate land and bridge collisions, LOD, orbit scenery and water physics remain unfinished. The campaign uses eight short encounters with shared AI and scaled bosses. Free roam and rescues use markers in place of scripted events. One race includes a position ghost. Suits share parts and some abilities. Touch and controller mappings are partial. No co-op, full achievements or verified frame-rate target yet.

## Credits

**AEGIS by Mnilax**  
[https://github.com/Mnilax/aegis](https://github.com/Mnilax/aegis)  
[https://x.com/mnilax](https://x.com/mnilax)

[AEGIS Attribution License 1.0](LICENSE) · Copyright (c) 2026 Mnilax. Engine sources are based on revision `25d61f1164977eeb1739b3f65f5efcb68875e3c7`. IRONCLAD adds a new game structure, original rigged armor and characters, a geographic city, new rendering and flight integration, and its own HUD and objectives. This is an independent project.

- [Three.js](https://threejs.org) · [MIT](public/THREE-LICENSE.txt).
- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), from [BBBike](https://download.bbbike.org/osm/bbbike/NewYork/). Derived map database distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- [Table Mountain 2 Pure Sky](https://polyhaven.com/a/table_mountain_2_puresky) and [Kloppenheim 05 Pure Sky](https://polyhaven.com/a/kloppenheim_05_puresky) by Poly Haven artists, CC0.
