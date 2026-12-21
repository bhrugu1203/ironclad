# IRONCLAD

Playable Three.js / TypeScript prototype. All geometry and textures generated locally.

Run `npm ci` then `npm run dev`. Open the printed localhost URL in desktop Chrome. Use `npm run build` for static hosting at the domain root. With Vite on port 5173 and Chrome installed, `npm test` smoke-tests mode launches.

Enter launches free roam. Click the scene to capture the mouse. WASD moves, Space rises, C dives, Shift boosts, X brakes, B reverses and Z rolls. Click fires, E charges a beam, R fires a missile, Q punches, F shields and G activates suit power. Escape pauses. In photo mode use WASD and mouse, P cycles filters, O turns the suit and K saves a PNG. Progress stays in localStorage for this origin.

## Scope

The city is a compressed fictional approximation. Landmarks are primitive silhouettes. Several requested landmarks, detailed transit, pedestrians, accurate land and bridge collisions, LOD, orbit scenery and water physics remain unfinished. The campaign uses eight short encounters with shared AI and scaled bosses. Free roam and rescues use markers in place of scripted events. One race includes a position ghost. Suits share parts and some abilities. Touch and controller mappings are partial. No co-op, full achievements or verified frame-rate target yet.
