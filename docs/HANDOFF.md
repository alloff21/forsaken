# FORSAKEN — development handoff to Codex
Snapshot: 2026-12-16. Baseline code commit: ef6458e64fad94b500da21073eb597469cec28be. Current application version V0.2.15. This document transfers available development context, not a verbatim transcript. No gameplay changes are included in this handoff.

## 1. Product and approved requirements
Russian-speaking owner; browser-based 3D FPS in the style of CS2, called FORSAKEN. Large abandoned industrial factory, approximately 350 x 350 m. Aim for realistic modern mobile/indie shooter visual quality on MacBook Air M3, target comfortable 60 FPS. Babylon.js + TypeScript + Vite; WebGL currently, WebGPU with fallback and Havok/navigation mesh planned, not implemented. Single-player: one human and nine bots, 5v5 and free-for-all/battle royale, adjustable bot difficulty (five levels planned), 18 weapons planned, visually accurate contemporary firearms. No saves; design architecture for later multiplayer. Weapons, bots and multiplayer are not implemented. Current stage is environment art and level design. Do not advance to combat before environment quality is accepted.
Repository https://github.com/alloff21/forsaken ; deployed game https://alloff21.github.io/forsaken/ ; Pages via GitHub Actions. Only this repo is in scope. User tests releases on MacBook and provides checklists/screenshots. User explicitly requests security checks of entire code on each update.

## 2. Latest feedback (V0.2.15, verbatim)
Результаты V0.2.15:
Подтверждено: Игра запускается без ошибок
Не подтверждено: Трава покрывает всю необходимую территорию
Не подтверждено: Густота травы достаточная
Не подтверждено: Трава не появляется и не исчезает
Подтверждено: Запорные механизмы контейнеров выглядят реалистично
Не подтверждено: Качество текстур заметно повысилось
Подтверждено: Новые интерьерные модели отображаются
Подтверждено: Металлические фермы выглядят естественно
Подтверждено: Освещение интерьеров улучшилось
Не подтверждено: Интерьеры стали существенно реалистичнее
Подтверждено: Предыдущие улучшения сохранились
Подтверждено: Управление и коллизии работают
FPS: 60
Замечания: Трава вся исчезла. Я просил полностью переделать интерьры всех зданий и подземелья, а не добавить немного элементов. Посмотри на реренсы и переделай весь интерьер в более реалистичный, переделай - это замени все примитивы на что-то более подходящее по форме.

Earlier explicit feedback: grass must populate all eligible land at start, with no popping; user wants to see performance impact. Ground should read as dense grass with irregular bare patches, not dirt with scattered blades; seamless road/soil transitions; no obvious tiling. Containers should resemble actual maritime containers, different colors and correct hardware. Wagons should have wheels, bogies, suspension, doors and realistic details. User asked whether agent can render fragments of actual game, compare to photos and reproduce reference objects accurately. Do this using browser/renderer where available, not only concept images.

## 3. Next release V0.2.16 (approved, not started)
A. Diagnose grass disappearance BEFORE increasing density again. Compare src/turf.ts and grass.ts between V0.2.14 (visible, stable, too sparse) and V0.2.15 (user reports all grass gone). Inspect shader compilation, thin instance attributes, bounding info and culling, clone enabled state, CPU/GPU resource counts, imported glTF errors, browser console. V0.2.15 changed tile size 8 to 16 m, step .25 to .20, candidate count and masks; cause not verified. Roll back only offending code or use stable alternative; ensure base grass photo layer, permanent dense low/mid foliage and taller weeds. Do not create/dispose or hide by camera distance. Standard frustum culling fine if correct. Exclude actual building footprints, roads and infrastructure; avoid unnecessarily large exclusion areas. Use bounded buffers/asset instancing, verify whole-map coverage and startup cost. Screenshot multiple outdoor locations and track FPS/p95 and memory. 60 FPS with missing vegetation is not meaningful performance headroom.
B. Replace existing primitive interior objects across ALL buildings and basement, rather than overlay extra decorative props. Use licensed authored models, detailed modular geometry, distinct surface materials, believable equipment and proper scale. Preserve collision routes, doors, mezzanine and basement access. Remove superseded primitives.
- Production: high industrial hall, steel lattice trusses, bridge crane with trolley/hoist, catwalks and mezzanine, lathes/machine tools, cabinets, electrical conduits, industrial tanks/pipes, worn floor, local dirt/debris/puddles and credible lighting.
- Warehouse: realistic pallet racks with diagonal braces and stored cargo, pallets/wooden crates, worn containers, forklift/hand truck, loading bays, signage/markings, grime and open travel lanes.
- Maintenance/rail service: real workshop equipment, tool benches/chests, mechanical spare parts, flanged curved pipe assemblies, inspection equipment, hoists; rail/wagon inspection area if layout permits safely; preserve traversability. 
- Admin: believable partitions, door frames, office furniture, chairs, shelving/filing cabinets, electrical fittings, papers, damaged finishes. 
- Basement: damp concrete/brick, proper service pipes with flanges and bends, valves, cable trays, switchgear, ventilation grilles, emergency lights, wet stains and puddles, niches and service clutter; preserve ramp and escape route.
C. Containers: keep improved locks (accepted V0.2.15); refine panels, seals, hinges and paint/wear only if justified; do not regress. Wagons already improved/accepted, keep.
D. Materials: 2K alone was not visibly better. Audit UV scale/texel density, texture sampling, normal/roughness/AO maps, actual material assignments, environment lighting, surface grime decals and nonuniform aging. Use actual photographic assets and reference comparison.
E. Visual QA: launch local project in real browser if available, capture actual rendered screenshots at fixed viewpoints in all five interiors and outdoor spots. Compare composition, silhouette, proportions, materials, lighting, debris and geometry with references. Keep concept images explicitly labeled; never call generated image an in-game screenshot. Report missing tooling or untested areas. Add repeatable screenshot/debug camera workflow if helpful.
F. Security: review whole codebase and dependencies, document findings and scope, run build/audit and verify deployment. No claims of comprehensive pentest unless performed.

## 4. Art direction and visual references
User provided a mobile shooter screenshot as target quality; realistic worn concrete, brick, steel, rich props, natural turf and non-obvious tiling. Three generated concept images were shown in previous chat, NOT actual game renders: abandoned production hall with overhead crane, steel trusses, skylights, mezzanine, worn machinery, wet floor, readable cover; warehouse with faded shipping containers, racks, forklift, pallets, loading bays and grime; rail workshop with detailed boxcar, wheels/suspension, workbench, spare parts and inspection trench. Original screenshots/concepts are not in this repo; user may attach them in Codex. Do not assume access. Reference descriptions here preserve intent. See docs/ASSETS.md for actual asset sources and door hardware references. Poly Haven CC0 materials and models preferred, verify license and download metadata. Gaussian Splatting explicitly rejected; retired experiment in V0.2.12.

## 5. Code map (verify against live source)
- src/main.ts: WebGL Engine, UniversalCamera following independent hidden collision body, fixed timestep 120Hz, manual pointer lock mouse .002 rad/pixel, walk 6.5 m/s, sprint 10, jump buffer .18s, ground grace .10s, jump velocity 6.2, gravity 18, collision ellipsoid .4,.85,.4, camera offset .78. Spawn (-5,.85,12), camera faces pilot near (-16,1.8,20). Preserve validated movement. Sky gradient, hemi1, sun2.4, PCF2048 shadows, fog. FPS HUD.
- src/map.ts: 350m factory, box helper (UV scaling, materials, collision). Production center (-45,45) size 55x80x12; warehouse (52,48) 42x62x9; admin (-48,-48)32x38x7; maintenance (50,-50)38x48x8. Building entrances on sides/end centers. Mezzanine x=-62 z29..59. Basement footprint x=-110..-70 z=-140..-125, 4m deep, ramp, partial ceiling, guardrails. Road axes width13. Yard containers x90 z-80+i*9; rail line z125, six wagons. Old primitive machinery/racks/office/pumps remain in map.ts and must be replaced, not simply obscured.
- src/materials.ts: PBR color/normal/ARM for building materials; custom terrain separately. Texture UV scaling in map.ts needs audit.
- src/artPilot.ts: world-space custom terrain shader applied to map ground/roads and pilot; photographic soil, grass, dry, gravel, asphalt, soil/gravel normals, shared coverage DynamicTexture, noisy transitions. Pilot visual relief x=-31..-9,z0..30 on flat collision foundation. Shader approximates lighting, not full PBR/shadows.
- src/terrainField.ts: deterministic CPU noise and coverage field.
- src/turf.ts: procedural thin folded blades, shader and grain texture, persistent all-map thin instances. V0.2.15 grass regression suspect; verify.
- src/grass.ts: imported Poly Haven grass_medium_01 and weed_plant_02, normalization and spatial thin instance batches, no distance-based disabling since V0.2.14.
- src/debris.ts: beveled chipped brick meshes and procedural clay pore material; piles with irregular sizes.
- src/puddles.ts: five irregular road puddles, shared bounded 512 planar mirror texture, alpha margins.
- src/industrialProps.ts: containers, wagons and interior additions. Six colors, 20/40ft containers; door hardware refined V0.2.15. Wagons have eight wheels, two bogies, decorative suspension, static doors, fictional 3m track gauge. Trusses/hooks/fixtures; existing geometry not full interior overhaul.
- src/interiorModels.ts: optional imported model groups, normalization, clones, local lights; check actual asset availability and clone/placement correctness.
- scripts/fetch-assets.mjs: build-time download from exact HTTPS api.polyhaven.com and dl.polyhaven.org, no redirects, timeout/size, upstream hash/size, JPG/PNG magic, glTF dependency path and extension allowlists, SHA256 manifest. Main structural textures prefer 2K with 1K fallback. New optional models metal_tool_chest, hand_truck, industrial_caged_sconce, industrial_pipe_lamp; individual failure allowed. Verify CI logs/manifest, don't assume all imported.
- index.html CSP, src/style.css, package.json, CI workflow. src/lab.ts retired stub, no SPLAT runtime.

## 6. Version history and acceptance
- V0.1.1 entrance fix; jump still broken. V0.1.2 independent collision body/fixed physics, user liked sensitivity/speed. V0.1.3 jump buffer/probe/grace and floor z-fighting fixes, user confirmed stable. Commit fadf0f58c6f9e24658b1caaf31bcd8706fe6234a.
- V0.2.0 industrial props, mezzanine ramp, shelves, office, rail wagons, security hardening. 7/7 checks passed; no noticeable FPS drop. 08f7245f95bb0a42856013fb00066db71e9f15ca.
- V0.2.1 true window apertures, basement, yard lamp posts. 8/8 passed. 3f1ff27670a5d545df52dd52446c9600555f7955.
- V0.2.2 procedural 512 textures/grass; build fix ICanvasRenderingContext getImageData. 7/9, metal and vegetation failed. a6e1766d4c319414222519f15b4895384d8367c9.
- V0.2.3 procedural rust/grass poor realism rejected. b3a74a0b869f415d5d137a5b37c3ddce1ff38cc7.
- V0.2.4 switch to Poly Haven CC0 PBR; metadata fix 780d777bd43440c0a85ab7fb727e4c16a60c001d, build/deploy success. User saw grass stripes, flat buildings, same steel everywhere.
- V0.2.5 facade depth and distinct metals, volumetric grass. 8/10, stripes and natural plants unconfirmed. 85192197670693d3ab346cd289440af101a02d00.
- V0.2.6 remove ground normal/ARM, ground shadow toggle; stripes gone, grass density/realism poor. 4419b522ec8c77d8aef84e5f973c022605895a49.
- V0.2.7 photo atlas, procedural plants; screenshots blocky leaves and repeating ground. 0482f7c41aae1487cb1b78f4c7724690bcf6b9b9.
- V0.2.8 glTF plants, four photos, sparse rubble; user saw little improvement. 23ccbfd64bad6ab7c914a3d72bf8c4680a7a680a.
- V0.2.9 pilot terrain/noise/relief, debris; user disliked rectangular dirt boundary and brick wall texture on fragments; wanted puddles. f4156fedc617a7bf53f9564ca0637c6a2f7cbf22.
- V0.2.10 individual clay fragments and puddles; user liked puddles/debris improvements, wanted chaotic pile sizes, blurred transitions, no repeating ground, realistic dense vegetation. 06f9fc50933ef1d1c041b9cea6d3cc4f793d2575.
- V0.2.11 local SPLAT lab, abandoned by user. d1f0355afea1adfbe94118b9caff696b4ebca681.
- V0.2.12 unified terrain, noisy asphalt transitions, turf, variable debris. 9/10 tests; ground not grass with bare patches, blades looked drawn and too sparse. 44abc6e94f68c41f0aced0452cca6947dc804823.
- V0.2.13 dense narrow folded turf, shared mask. User says ground improved, grass pops in/out. Requested permanent whole-map grass, containers, wagons, interiors. 065a82401c5284d0c83df6907b384aa1454f0dc6.
- V0.2.14 static full-map grass (16 candidates/m²), detailed containers and wagons, interior props. User confirmed 60 FPS, no popping, transport better, entrances and puddles fine; coverage/density, lock gear and interiors failed. 2b9a45bb6a360307ff15c961ec2d9cf9c4a87171.
- V0.2.15 25 candidates/m², larger tiles, lock gear, 2K textures, optional imported assets, trusses, lights. Latest feedback above. ef6458e64fad94b500da21073eb597469cec28be.

## 7. Build and safety
Run npm install --ignore-scripts (until lockfile available), npm run assets, npm run build, npm audit --audit-level=high; npm run dev binds loopback. Inspect workflow for exact commands. Preserve CSP same-origin runtime, least privilege and pinned actions, no runtime third-party calls. Remaining debt: lockfile/npm ci, independent reviewed asset hash pins (upstream MD5 is not independent), verify deploy action pin, decoded asset complexity limits, full security audit and browser security tests. GitHub Pages meta CSP cannot enforce frame-ancestors. Future multiplayer must be server-authoritative; no secrets or trust in client. No pentest completed. Report real test outputs.

## 8. V0.2.16 implementation

The V0.2.15 report and plan above are historical. The V0.2.16 pass replaces the machine, bench, rack, pump, office and basement stand-ins. It also brings existing detailed containers and a wagon indoors. Added worn concrete floors, glazing grids, contact shading and local wet areas. See ASSETS.md for CC0 imports. The concept images informed room composition and scale. The originals and historical screenshots remain outside the repo.

Browser diagnosis showed 1,982,640 enabled turf instances in the old scene. Babylon binds thin-instance vertex buffers to Geometry. Reusing the same geometry for differently placed clone batches overwrote the instance streams. The same test camera showed bare ground before isolating the geometry and visible grass after. Both vegetation layers now isolate batch geometry. Each of 462 populated meadow tiles uses one static buffer. 338,247 clumps of three intersecting cutouts replace the old folded mesh layer. The scanned plants are less frequent to limit total geometry. No distance switch. Exterior coverage is still subject to frustum culling. Look for cutout edges at grazing angles.

Local Chromium WebGL with software rendering, fixed camera QA in metres (eye to target):
- Spawn (-5,1.63,12) to (-16,1.6,20), east yard (105,1.6,60) to (98,0,66).
- Production (-36,1.65,19) to (-34,1,15), warehouse (44,1.65,36) to (40,1.6,30).
- Admin (-57,1.6,-44) to (-58,1,-50), depot (45,1.65,-55) to (43,1,-60), basement (-86,-2.36,-132) to (-75,-2,-136).

Local build and audit passed. Validate on M3 with sustained frame timings, all entrances, stair, ramp, collision clearance and repeated turns in the yard. Software-rendered readbacks are too slow for a hardware FPS conclusion. Remaining visual differences include simplified lighting, limited small clutter, no forklift and no inspection trench. User acceptance pending.

## 9. V0.2.17

V0.2.16 feedback confirmed full grass coverage and improved interiors. Requested height variation, bushes, sunlight and more realistic textures. Kept all 338,247 meadow placements on 462 tiles. Spatial noise and individual variations now control height, with seed heads and dry tips. There are 227 deterministic shrub sites across all four quadrants, with three glTF collections of independently normalized specimens. No new collision bodies or distance-based activation. Daylight includes warm directional light, cool fill, HDR reflections, a visible sun and a shared outdoor shade mask. The mask approximates large obstacles on flat ground and does not resolve fine foliage or detailed window shadows.

TypeScript, production build and dependency audit passed locally. Chromium software WebGL checks covered the V0.2.16 spawn and field cameras, plus road (-2,1.63,12) towards (0,1.6,28) and sun (0,1.63,0) towards (9.2,11.63,-4.9). Checked all 172 asset hashes over the preview server. The larger asset set is about 163 MB on disk. Check first load, frame time, texture memory and distant vegetation on M3. Hardware performance and user acceptance remain open.

## 10. V0.2.18

V0.2.17 feedback identified apparent container motion at rest facing doors. The player repeatedly fell through the collision clearance before the next floor correction. Hold vertical position only after confirmed landing on flat support within the solver tolerance. Horizontal movement and jump evaluation run first. No container geometry, materials or collision shapes changed.

Regression check in Chromium with the real scene and fixed 120 Hz simulation. After 30 settling ticks, measure 120 idle ticks at (100,-71), (95,-80), (50,22), against the door by walking west from (100,-71), on the mezzanine after walking north from (-62,27), and below ground after walking east from (-112,-132.5). Vertical range fell from 7.5 mm to zero at all six locations. Peak jump rise remained 1.042 m. With only container visuals and lettering shown at (99,-71) looking west, five consecutive 60 Hz samples were pixel-identical after the fix. Await user confirmation on Mac.

## 11. V0.3.0 — local training

The user confirmed the idle camera fix and accepted stage 2. See ROADMAP.md for the proposed sequence after the environment milestone. Stage 3 begins with local team and individual practice. The original factory exploration start remains available. The session configuration is applied on successful pointer lock. Esc pauses simulation, resume preserves positions, new sessions reset the player and reuse nine figures. Difficulty currently controls movement speed only. Participants patrol separate lanes without combat, pathfinding, physical player interaction, scores or win conditions. Next work is the round lifecycle.

Five Node tests passed. Chromium rendered the team setup, four teammates and five opposing figures. A separate simulation check in Chromium with rendering skipped verified moving actors, frozen state during pause, resume, mode switches, disabled actors during exploration and no duplicates after restarting. Software rendering does not establish M3 performance.

## 12. V0.3.1 — player contact

The user confirmed mode selection and visible bots in V0.3.0 and reported walking through them. All nine patrols now check player contact at each fixed step. The player can slide around a figure. A blocked figure pauses its animation and route clock until the player moves away. Patrols still follow separated lanes and do not plan detours. Exploration has no active figures.

Nine session tests passed. Chromium simulation checks covered both team sides and free-for-all, including running, jumping, stepping aside and resuming movement. Minimum horizontal separation was 0.73 m. A close-up confirmed opaque body materials. MacBook Air M3 performance remains unverified.

## 13. V0.3.2 — timed training

User accepted V0.3.1 contact. Both practice modes now have three seconds of preparation followed by two minutes of movement. These are initial tuning values. Exploration remains untimed. Losing pointer lock pauses the clock. At timeout the game releases the mouse and reports the active configuration, duration and actual horizontal distance travelled. Replay reuses the configuration with fresh positions and statistics. Stage 4 will introduce gameplay interactions, scoring and win conditions.

Production build and all 12 Node tests passed. Chromium with accelerated time and rendering limited to capture verified countdown, movement, pointer unlock, resume, time expiry, replay (2 m reset to 0 m), free-for-all and untimed exploration. Captured the results screen at 800 × 450. No real-time performance measurement on M3.

## 14. V0.4.0 — local elimination rules

The user requested stage 4 and a single publication including V0.3.2. See ROADMAP.md for controls and rules. Each new session shares one roster between the collision solver and the game. Disabled actors neither move nor block the player. Left click or hold sends game pulses. A solid mesh or teammate blocks the interaction. The last active team wins, or the remaining solo player. Solo play ends on local elimination. Team play switches to an ally view until the result. At timeout the highest surviving score wins with draws on equal scores. Bot movement is still restricted to fixed lanes. The initial interaction uses abstract effects. Full navigation, coordinated behavior, equipment art and balance remain future work.

17 Node tests passed. Chromium ran the production build with accelerated time and selected render frames. Captures at 1060 × 680 confirmed the team HUD and results. Checks included a temporary wall in the test scene, teammate protection, four hits for one point, 1–0 victory at timeout, pause, replay with zero points, a draw, early solo defeat and untimed exploration. The first test without rendering had invalid collision transforms. Rechecked after rendering and separately with initialized world matrices. No M3 benchmark.

## 15. V0.4.1 — five-minute rounds, zone damage and victory hold

User requested five minutes in both timed modes, ten seconds before results on victory, falling figures and 100 HP for head hits. Selected 40 HP for chest, 30 for abdomen, 20 for legs and 15 for arms. Both player and bots use the same local damage table and animated meshes. The first-person model becomes visible on elimination. Falling is an authored joint animation with a floor probe for the human player. No per-limb terrain physics, so stairs and tight spaces can cause clipping. Fallen figures are excluded from movement and pulse interaction and reset on new sessions.

19 Node tests and production build passed. Chromium with controlled time and selected render frames confirmed all five zones, a 5:00 start, a single point for elimination, falling and persistence, ten seconds before victory results, immediate defeat results and replay. Captured the final pose and victory banner from a close camera. MacBook Air M3 performance remains unverified.

## 16. V0.5.0 — initial bot navigation

User requested immediate publication of the first stage 5 release. The live patrol controller uses a one-metre grid built from scene collision bounds, including late prop collision boxes. Bots visit the central streets and four ground floors, split routes, avoid each other, react to nearby visible opponents and briefly share observations with nearby teammates. Difficulty controls speed, scan and reaction intervals and pulse cadence. The old lane function still provides spawn poses and isolated contact fixtures. No vertical or outer perimeter navigation. Conservative bounding boxes may close narrow spaces and crowding may delay progress.

Production build and all 24 tests passed. In instrumented Chromium, advanced navigation independently of combat at 120 Hz against 344 obstacle boxes. The team run reached all four buildings with no overlap in sampled positions. Captured a warehouse figure at 1060 × 680 after 18 simulated seconds. Confirmed independent solo target selection on mode switch. Also checked actor separation over 45 simulated seconds in both modes across all five difficulties on an open grid. No MacBook Air M3 measurement.

## 17. V0.5.7 — combined stage 5 release

The owner requested one publication through 5.7. See V0.5.7.md for the controls, gallery and limitations. The gallery is from the actual local production build with controlled frame timing, selected camera positions and the FPS label hidden. No reference images were published. The 11 body meshes per figure use a procedural joint hierarchy and three uniform atlases with five equipment variants. The gallery and game use original stylized models. Photorealistic character art and accurate reproductions of contemporary equipment are not delivered. The 18 fictional pulse loadouts are six body designs in three series, each with a separate charge, range, interval and zoom profile. The rigid first-person model batches down to six meshes. Input covers stance, lean, first aid, selection and recharge, team orders, scoreboard and map. Five difficulty settings affect movement, reaction, cadence and variability. The 345 × 345 navigation grid uses designated entrances for the depot yard, production mezzanine and service basement. Routes are constrained to the authored connections. Additional vertical geometry requires new links.

Verification included 30 passing Node tests, TypeScript, Vite, npm audit and instrumented Chromium. Checked every loadout and five orders, both training modes, exploration, score, replay state, supply use and victory. Simulated one idle-player match per mode and difficulty with fixed-step movement and accelerated updates. Solo elimination occurred at 52.8, 29, 18.4, 6.4 and 5.8 seconds from beginner through expert. This small sample does not establish human balance. Retested a four-bot order sequence on captured scene bounds after fixing a crowd jam. All four reached the deck, then basement, then the far yard, with no sampled solid overlap. Rest height range was zero at the six V0.2.18 points. Jump rise stayed 1.042 m. Confirmed 462 tiles and 338,247 grass clumps. Local captures reported 270 and 1,319 active meshes with about 295–328 MB of JS heap. Software rendering does not verify 60 FPS on MacBook Air M3. Retain the five-minute limit, 10-second victory hold and separate exploration mode.

One additional unmodified render-loop cold-start run in software Chromium at 800 × 450 reached DOMContentLoaded in 20.99 s. The first 13 requestAnimationFrame intervals had a median of 1,509 ms and nearest-rank p95 of 7,948 ms during loading. This is a startup sample on SwiftShader, not a steady-state GPU benchmark.

## 18. V0.5.15 — combined release from V0.5.8

The owner extended the single publication through V0.5.15. See V0.5.15.md for controls, limitations and in-engine screenshots. Default matches retain five minutes, 5v5 and ten seconds after victory. Side changes keep participant identities. All-vs-all continues after player elimination for spectating. Speech is local prerecorded synthetic audio. No reference archive content is published.

36 Node tests passed including ragdoll settlement at eight angles, side changes and scoring. TypeScript, Vite and npm audit passed. Instrumented Chromium exercised all 18 selections, orders, health, camera flight, a 2v2 three-round sequence and replay, timed victory, solo and exploration. One test shot dealt 100 HP to the head. All six stationary measurements including container doors showed zero vertical spread, jump rise 1.042 m. Grass held 338,247 clumps in 462 tiles. Captures had 223–276 active meshes, 4.94–5.77 million active indices and about 324–328 MB JS heap in the road view.

The final build ran 20 accelerated matches on one Chromium page, both modes and all difficulties, totalling 2,193 simulated seconds with no nonfinite actor matrices. Mesh count reached 3,098 after loading and remained there for 16 matches. Movement used 120 Hz, combat and poses 10 Hz with rendering bypassed. A separate 216,000-step ten-participant navigation run on captured map bounds found no blocked cell occupancy, minimum bot separation 0.6900 m. Automated idle-player tests cannot establish human balance.

A separate real-time Chromium run on the first V0.5.15 candidate (before final changes to the fall solver, motion, radio, material and shadow settings) used stock rendering at 640 × 400 on SwiftShader with 10 participants. DOMContentLoaded took 38.03 s with concurrent testing. The same page ran 1,805 seconds across two round changes with no console or page errors. It recorded 286 frame callbacks at last sample, median interval 4,933.1 ms, p95 10,599.5 ms, ending JS heap 376 MB. Software rendering severely limits simulation progress because physics catch-up is capped. This checks page stability only. A 60 FPS / 16.7 ms frame target on Apple M3 remains unverified. Retest on hardware, especially near complex buildings.

## 19. V0.6.0 — isolated visual study

The owner requested a first pass with freely reusable assets and approved publishing the separate study.html page. The root game retains V0.5.15 and its gameplay. Both pages share a Vite production build. See STUDY.md for asset preparation, screenshots, controls and limitations. No replacement of the main actors, weapons or engine has been accepted yet.

Four self-contained GLBs (about 31 MiB total) are tracked as offline Blender exports. The scout uses a low-poly CC BY base with a new seven-bone walk rig, field cloth, goggles and webbing. The CC0 rifle is the strongest candidate from the first pass. Hand fit, leg articulation, glove materials, boots, rendering cost and repetition of the factory facade need further work. The reference still shows much more ground variation and natural light.

Local checks included 40 passing tests, TypeScript, Vite, temporary-lock npm audit and Chromium. Captured all three modes at 1060 × 680. Checked walking toggle, rotation, zoom, hiding the HUD, credits and returning to the V0.5.15 menu. After a raised trim piece was spotted, its height was corrected and the facade re-exported. In the final capture run, DOMContentLoaded was 2.86 s, the study controls appeared at 7.20 s and JS heap at that point was about 156 MB. Chromium SwiftShader showed under 1 FPS during those captures. No native hardware result is available.

## V0.6.1 · foot placement and carry pose on study.html

The user reported gliding and an unnatural hold. The study now places alternating feet on fixed points along the arc, completes a stop in place and resumes without resetting. The new GLB rig solves knees and elbows against boot and rifle targets. Contact shadows follow individual boots. Both views share a fixed glove pose. Yard movement now eases into and out of walking and drives camera and rifle sway from distance travelled. The main game stays at V0.5.15.

Local verification passed 43 tests, TypeScript and the production build. A 15-second simulated circuit using the exported hierarchy measured sub-millimetre planted-foot drift and sole contact gap. A separate wrist-marker check also stayed below 1 mm. These are geometry checks on level ground, not motion capture or validation of finger contacts. Chromium SwiftShader verified start, stop, rotation and zoom. See STUDY.md for captured frames, including the side pose sampled 0.87 seconds into movement with the simulation clock controlled in Playwright. A software run with concurrent browser work took 9 s to show controls and reported 183 MB JS heap at readiness. A separate instrumented sample recorded 97 active meshes, 3,548,640 active indices and 2.82 s frame delta. This is not a Mac M3 benchmark. Visual acceptance and hardware performance remain open.

## V0.6.2 · movement and field kit on study.html

User feedback on V0.6.1 concerned mechanical movement, textures and the soldier model. The study now varies cadence with route position and side, narrows the stance, changes foot pitch between lift and landing, counter-rotates shoulders and pelvis, and turns the head into the bend. Early braking shortens a step. Later braking finishes it before bringing the feet together. The closer inspection camera now frames the shoulders. The model has new field fabric, webbing, helmet, gaiter and folds. The 6,193,324-byte scout replaces the 3,884,960-byte model. The main game remains V0.5.15.

Local checks passed 44 tests including stops at 36 different phases, a full circuit and grip stability. A new material check guards against loss of base colour factors on GLB export. TypeScript, Vite and temporary-lock audit passed with the existing Vite chunk size warning. The gait is still procedural and assumes a flat route. Fingers remain fixed. User visual acceptance and testing on MacBook Air M3 remain outstanding.

Chromium at 1060 × 680 verified the yard, walking toggle, weapon view and return to the V0.5.15 page. A separate capture with controlled simulation time sampled the side pose at 0.974 s and the zoomed view after stopping. SwiftShader under concurrent browser load took 7.9–10.3 s to reach controls with 164–174 MB JS heap. Inspection samples counted 94–102 active meshes, 3.26–3.73 million active indices and 2.62–10.32 s frame deltas. This software setup cannot assess real-time smoothness.

## V0.6.3 · separate range.html

Local inspection page for DanlyVostok's supplied GLB. Press 1, 2, 3 or 0 for pistol, carbine, rifle or the original idle. All three poses use both arms, with wrist targets sampled at 33 times per weapon in tests. The pose test measures wrist position only. Fingers still follow the original clip. No combat, walking or reloads here. Earlier experimental changes to the old scout were left out of this commit.

Local checks passed 46 tests, TypeScript, production build and audit. Chromium with SwiftShader at 940 × 660 showed controls after 5.57 s with about 97 MB JS heap. Checked switching, reset, credits and HUD visibility. See RANGE.md for captures. This is not an M3 benchmark. No public deployment requested for this version.

## V0.6.4 · Локальный оружейный полигон

На /range.html обновлены три позы по фотографиям. Клавиша G меняет сторону крупного плана. Ссылки, ограничения и кадры находятся в RANGE.md. Основная игра и опубликованная версия без изменений.

Пройдены 46 тестов и сборка. Проверены 500 кадров ожидания на каждое оружие с допуском смещения запястий 1 мм. В Chromium проверены переключение оружия, крупные планы и возврат к исходной позе. В локальном запуске с программным рендерингом загрузка заняла 5,68 с, JS heap около 102 МБ. На Mac M3 производительность не измерялась.

## V0.6.5 · Сравнение команд на /range.html

Два экземпляра исходного GLB с независимыми скелетами. T меняет совместный и одиночные виды, G приближает хват выбранного бойца. У B новая кепка, песочная форма и облегчённое снаряжение. Балаклава, очки и базовая броня общие. Кадры, ограничения и управление в RANGE.md. При замене исходного GLB нужно сверить состав подсумков, единицы координат и привязку головы в rangeTeams.ts.

47 тестов прошли, production-сборка успешна. Chromium с программным WebGL показал обе команды с карабинами и винтовками, отдельно проверены обе стороны хвата B с карабином и пистолетом. На локальном запуске до появления управления прошло 6,74 с, JS heap около 112 МБ. Частота кадров на Mac M3 и распознавание в бою на дальних дистанциях не проверялись. Основная игра остаётся на V0.5.15.

## V0.6.6 · Оружие на полигоне

По запросу пользователя приоритет после V0.6.5 получили модели оружия. Варианты снаряжения внутри команд остаются в плане. Основная игра и персонажи не менялись. На /range.html доступны клавиши 1–5 для пяти моделей и 0 для исходной позы. Названия и точки опоры задаются в src/rangeWeapons.ts. Старые упрощённые пистолет и карабин заменены. Четыре новых GLB занимают около 4,9 МиБ. Исходники моделей перечислены в ASSETS.md. Это визуальный осмотр без стрельбы и перезарядки.

Пройдены 48 тестов, включая 500 отсчётов анимации на каждое оружие, и production-сборка. Проверены 10 сочетаний модели и команды в Chromium с программным WebGL. Кадры сохранены в RANGE.md. В одном локальном запуске до появления управления прошло 6,95 с, JS heap около 115 МБ. Быстродействие на Mac M3 не измерялось.

## V0.6.7 · Новый пистолет

По запросу пользователя заменён пистолет слота 1. При открытии /range.html оба бойца показывают Glock 18. Кнопка «Хват» и G включают крупный план с отдельной дистанцией для пистолета. Слоты 2–5 и основная игра без изменений. Ходьба и бег остаются в плане.

Сборка и 48 тестов прошли. В локальном Chromium с программным WebGL управление появилось через 6,51 с, JS heap около 115 МБ. Проверены обе стороны хвата и устранён зазор у фонаря. Производительность на Mac M3 не измерялась.

## V0.6.9 · Финал полигона перед V0.7

По согласованному плану в один выпуск собраны отложенные варианты экипировки, движение, прицеливание, отдача, перезарядка и падение. Изменения ограничены /range.html, его модулями и четырьмя моделями public/range. Разработка V0.7 и перенос в игру не начинались. Основная игра остаётся V0.5.15.

Оба бойца выполняют одно упражнение. Камера следует за ними по кругу. Боковое расстояние между дорожками 1,32 м. В src/rangeMotion.ts рассчитываются опоры, сгибание конечностей, падение с затухающим отскоком и состояние оружия. В src/rangeEffects.ts показано движение отделённых деталей и падение оружия. Четыре комплекта доступны из меню рядом со стойкой. Клавиши и ограничения описаны в RANGE.md.

Выполнены npm test (53 теста), npm run build и аудит. Chromium с программным WebGL, 970 × 660, выход к управлению за 8,14 с, JS heap около 131 МБ в одном локальном запуске. Проверены совместные шаг и бег, прицел из приседа, счётчик выстрелов, перезарядка, падение, возврат и мобильное кадрирование. Во время проверки исправлены наклон головы из приседа и смещение ног к соседней дорожке. Проверка на скелете охватывает обе дорожки и оба темпа. Возможны локальные пересечения экипировки и рук при переходах. Столкновения тел друг с другом, симуляция отдельных патронов и попадания в цели не входят в показ анимаций. Замеры на Mac M3 не выполнялись.

## V0.6.9a · Приклад на отдельном полигоне

У M4A1, 7.62, АКМ и Lightning точка поворота при отдаче теперь находится на затыльнике. Она следует за правым плечом, при перезарядке смещается вперёд на 48 мм и возвращается. Скорректированы разворот корпуса, локоть и положение второй руки. Это привязка к скелету без динамических коллизий с тканью. Основная игра и модели не менялись.

Выполнены 53 теста, включая проверку упора и отдачи в двух дорожках и возврата из перезарядки. Сборка прошла с предупреждением Vite о размере модулей. В Chromium с программным WebGL просмотрены промежуточные кадры выстрела и перезарядки четырёх моделей во время настройки. Финальная сборка при 700 × 430 открылась за 9,49 с, JS heap около 140 МиБ. Производительность на M3 не проверялась.

## V0.7.0 β · Первая интеграция на заводе

Пользователь разрешил V0.7 и публикацию на отдельной странице beta.html. Основной вход остаётся на V0.5.15, range.html на V0.6.9a. Пользователь попросил увеличить время до встречи. Команды начинают на разных концах завода, в 288–318 м друг от друга за корпусами. В одиночном режиме против всех выбраны десять разнесённых точек. См. docs/BETA.md.

Движение ботов управляет позой с полигона, положение приклада зависит от плеча. В матче используются отдельные объёмы попаданий на скелете. Для камеры выделены перчатки и рукава, для команд повторно используются материалы. Оружие получает отдельный инвентарь, анимации, оптику и синтезированные звуки. Набор из 18 комплектов основной игры сохранён.

Проверены сборка, 57 тестов и аудит npm. В Chromium с программным WebGL на промежуточной сборке выполнен ускоренный прогон 5×5 с неподвижным игроком и отрисовкой отдельных кадров. Первые выстрелы через 35,4 с игрового времени, исход через 106,7 с. Это единичный сценарий, после него изменено построение союзников. Просмотрены обе стороны. Полная сцена на программном WebGL рендерится очень медленно. Требуются замеры на M3, проверка оптики и анимаций в живом матче. Предупреждение Vite о размере модулей сохраняется.

При проверке камеры обнаружено отключение родительского узла перчаток. Фильтр исправлен. Отдельно просмотрен слой рук с M4A1 и Glock 18 в финальной сборке. На карте проверены также сетка 7.62 и меню выбора оружия.
