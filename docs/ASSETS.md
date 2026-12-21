# V0.2.4 asset sources
Powered by Poly Haven. CC0: https://polyhaven.com/license
- concrete: https://polyhaven.com/a/concrete
- brick: https://polyhaven.com/a/brick_wall_02
- steel: https://polyhaven.com/a/metal_plate
- rust: https://polyhaven.com/a/rusty_metal_02
- paint: https://polyhaven.com/a/green_metal_rust
- earth: https://polyhaven.com/a/sparse_grass
- asphalt: https://polyhaven.com/a/aerial_asphalt_01
Build-time import of 1K color, GL normal and ARM maps; same-origin hosting in dist. Run npm run assets before local dev/build. Manifest in deployed assets records SHA-256; upstream hashes are not independently pinned yet. HDR and vegetation models not included.

## V0.2.5
Structural beams use green_metal_rust, sheets use metal_plate, pipes use rusty_metal_02 with separate tint, rails use metal_plate with separate tint/roughness and UV density. Existing sparse_grass ground photo retained with reduced color saturation and no normal map; independent 3D grass clusters added. No new external source IDs.

## V0.2.6
Ground switched to Poly Haven brown_mud_leaves_01 color only (availability verified by CI, pending at commit time). No ground normal or ARM map. Grass remains procedural geometry, not scanned plant models.

## V0.2.7
Ground composite uses previously imported brown_mud_leaves_01 and sparse_grass photographic color maps. Bounded 1024 canvas, no ground normal/ARM; existing shadow settings unchanged. Five procedural vegetation variants including broadleaf weeds; not scanned plants.

## V0.2.8
New CC0 sources: grass_medium_01, weed_plant_02, gravel_ground_01, leafy_grass (Poly Haven). glTF package importer validates metadata, hashes and local paths. Four photo ground inputs. Model rendering and build pending verification. Facade rubble uses existing materials; no photo grime decals yet.

## V0.2.9
Pilot x=-31..-1, z=0..30 near production southeast corner; relief mesh x=-31..-9 with flat collision foundation. Four existing photographs sampled independently with world-coordinate nonperiodic noise; custom shader not full PBR, shadow/contact approximation only. Instanced rubble and larger imported plants. Procedural sky gradient, not HDRI. No additional external assets.

Pilot follow-up: initial camera faces the sample plot from the road at (-5,12). Ground relief is visual only, with existing flat collision foundation. No HDRI or full contact shadow pass yet.

## V0.2.10
Individual fired clay fragments use new procedural pore material (not masonry photo); five chipped geometry variants, physical dimensions approx 24x11x6cm before fragment scaling. Existing soil/gravel source IDs now import GL normal maps. Five road puddles share a 512 planar mirror texture; damp margins fade with vertex alpha. Water reflects selected scene geometry and procedural sky, not HDRI. Ground shader approximates wetness/specular rather than full PBR; physical floor unchanged.

## V0.2.12
Shared world-coordinate landscape shader across ground, road and pilot; grass-dominant multi-scale patches, noisy asphalt edge, near-camera opaque blade geometry plus existing glTF plants. No new source assets. Mixed pile radii/heights/counts. Ground collision geometry unchanged; custom shader still approximates lighting rather than full PBR/shadow receiving. Gaussian Splatting lab retired.

## V0.2.13
User confirmed 9/10 tests; turf density and realism remain below target. Narrow folded curved blades (approx 3–8mm wide) with procedural longitudinal texture and grass-specific lighting; 14 blades per tuft, up to 100 candidate tufts/m², near field 13m tile-center radius. Shared CPU/GPU coverage texture for consistent bare patches; existing imported grass and weed models retained. Not photographic blade textures; GPU and visual validation pending. Roads, puddles, piles and collisions unchanged.

## V0.2.14
Static full-map vegetation test: 25cm candidate spacing (16 tufts/m² before mask), 14 blades each, three cross-sections; reduced per-area density relative to V0.2.13 to bound whole-map memory. No distance-based culling for turf or imported plants; ordinary frustum culling remains. Eight 20/40ft-like containers with six faded colors, ribs, corner posts, door rods and original fictional stencils; six covered wagons, eight wheels each, two bogies, visible axles, coil springs, couplers, buffers, sliding door panels. Track gauge remains existing fictional 3m. Interior first-pass crane/lamps/fixtures, safety lines, cabinets and pallets; no new functional lighting, operable doors, inspection pit or full concept-art fidelity. Existing assets reused. Performance and collision regression unverified.

## V0.2.15
V0.2.14 user confirmed 60 FPS and persistent grass; insufficient density and coverage, container lock fidelity and interiors remain open. Full-map static 20cm grid, expanded grass mask and 12 blades per tuft. Container gear references: https://gavanasia.com/en/product/container-parts/container-door-locking-set-lg2566/ and https://www.conpargroup.co.uk/doorset.html . New CC0 optional models: https://polyhaven.com/a/metal_tool_chest , https://polyhaven.com/a/hand_truck , https://polyhaven.com/a/industrial_caged_sconce , https://polyhaven.com/a/industrial_pipe_lamp . Model imports validated at build time; availability not guaranteed until CI. Main architectural materials prefer 2K maps. Open lattice trusses, crane hooks, six localized practical lights. No actual rendered comparison or visual validation yet. Container doors remain static.

## V0.2.16
Poly Haven CC0, https://polyhaven.com/license. Resolve each ID at https://polyhaven.com/a/ followed by the ID. Separate concrete_wall_006, concrete_floor_worn_02 and wooden_rough_planks photographs with GL normals and ARM maps. UV spans are 4.8 m for wall concrete, 5 m for floor and 3 m for timber. The second floor UV channel carries traffic and oil marks.

Additional local 1K glTF models from the same source:
- Office furniture and stationery — metal_office_desk, painted_wooden_chair_01, office_notepads, wooden_bookshelf_worn, drawer_cabinet, desk_lamp_arm_01.
- Storage — wooden_crate_01, industrial_storage_cart, plastic_crate_01.
- Equipment — portable_welding_cart, rusted_wheel_rim_01, portable_generator, tool_cart, metal_stool_01, metal_toolbox, industrial_microscope.

The meadow uses an original procedurally drawn cutout atlas and the two existing scanned plant species. The lathe, pump assemblies, storage racks, service panels and pipework are original modular geometry. User references are excluded from the build and repository.

## V0.2.17
New Poly Haven CC0 assets, https://polyhaven.com/license. Resolve IDs at https://polyhaven.com/a/ followed by the asset ID.
- Shrub specimens from shrub_02, shrub_03 and wild_rooibos_bush, 1K glTF. Each node represents one plant.
- worn_asphalt, rusty_painted_metal, worn_corrugated_iron. Soil, leafy grass, gravel and asphalt request 2K maps. Terrain uses colour and soil/gravel normals, with the road colour desaturated under the warmer lighting.
- industrial_sunset_02, 1K HDR, local image-based lighting on PBR surfaces. The visible sky and sun are procedural. The shared terrain and grass shade texture is a static approximation from major building and equipment bounds and shrub positions.

## V0.3.0
The articulated training figures in src/patrol.ts use original procedural meshes and simple local materials. No new external models, textures or runtime services.

## V0.5.7

The articulated figures, joint profiles, fabric atlases, carried props, first-person equipment, supply boxes, map and synthesized effects are original procedural work in this repository. No third-party character or equipment files were imported. The release gallery contains Chromium captures of FORSAKEN including the previously documented self-hosted CC0 environment assets. The private visual references are excluded.

## V0.5.15

- The head in `src/head.json` is adapted from the [MakeHuman hm08 base mesh](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/3dobjs/base.obj). The file header explicitly releases the mesh under CC0 (September 2020, Data Collection AB, Joel Palmius and Jonas Hauquier). Only head and neck faces in the body group above y=5.86 were retained. Indices were remapped, polygons triangulated and coordinates translated, scaled and quantized. Head shapes, vertex colors, hair, eyes and gear are customized locally. No other MakeHuman assets, scripts or textures are bundled.
- The five radio responses in `public/radio` are original Russian lines synthesized offline with eSpeak NG 1.52.0 (Russian voice, speed 183, pitch 34), filtered to the radio band and converted to mono 16 kHz PCM. Only the rendered audio is included. No executable, voice database or speech service is shipped.
- The new equipment details, shell finishes, glove geometry, tread and prop effects are original game assets. The gallery uses only captured game frames. The private reference archive is excluded.

## V0.6.0 · standalone study

- [Equipped Soldier / Elite Soldier Model](https://opengameart.org/content/elite-soldier-model) by **hc / hackcraft.de**, based on [Police.blend](https://opengameart.org/content/policeblend) by **LeeZH**. Published here under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), including the derived scout.glb. The source archive is [elite_20120307.zip](https://opengameart.org/sites/default/files/elite_20120307.zip). Changes include removing the original carried item, reposing and smoothing the body, reworking materials, adding eyewear, gear and pads, skinning and a walk cycle. The original attribution is also included in public/study/LICENSE.txt.
- [FPS arms (rigged only)](https://opengameart.org/content/fps-arms-rigged-only), **para**, based on MakeHuman, CC0. The hands in support.glb are adapted from FPS ARMS RIG 1.blend. Reposed and smoothed with glove material. The static study mesh omits the IK rig and source texture.
- [Bolt Action Rifle 7.62](https://polyhaven.com/a/bolt_action_rifle_7_62), [Modular Factory Facade](https://polyhaven.com/a/modular_factory_facade) and [Modular Industrial Pipes 01](https://polyhaven.com/a/modular_industrial_pipes_01), **Poly Haven**, [CC0](https://polyhaven.com/license). The 1K glTF packages were verified against the Poly Haven API and converted to walnut.glb and works.glb. The latter combines selected pieces into a new three-storey facade. The asphalt, concrete, metal, environment lighting, crate, grass and bushes reuse CC0 assets from the existing build.
- [Preparation instructions and source checksums](STUDY.md). None of the private user references are included.

## V0.6.1 · movement study

The same credited sources and licences apply. The rebuilt scout.glb replaces the baked walk with a 14-joint rig, fitted sleeves, shaped boots and tread. The revised support.glb separates forearms from the shared gloves and adds fitted cuffs. The runtime uses one glove pose in both views. No additional downloads or source models are required.

## V0.6.2 · field clothing

The scout retains the credited CC BY 3.0 base. Original additions include a contoured helmet cover and rim, side rails, belt hardware, pouch webbing and trouser folds. Blender runs scripts/study/textiles.py during preparation to generate the field print, canvas and tangent-space weave normal map from a fixed seed. The three 512 × 512 maps are embedded in scout.glb. No new third-party assets or runtime hosts.

## V0.6.3 · separate equipment range

- [Soldier Full Tactical Gear](https://sketchfab.com/3d-models/soldier-full-tactical-gear-850593a8c7114c188395ba1849a66eb9) by [DanlyVostok](https://sketchfab.com/1799danly), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The user-provided 1K GLB is stored unchanged in public/range/soldier.glb, SHA-256 f00982db81b70687f89803fa1427f4caf99c324d64b6a0992ebf769ab054e71c. The range adjusts arm poses at runtime and adds equipment. Attribution is included in the page and public/range/LICENSE.txt.
- Original procedural sidearm and carbine. The range reuses the Poly Haven CC0 Bolt Action Rifle 7.62 and existing local PBR textures and environment.

V0.6.5 uses two instances of the same unchanged DanlyVostok soldier. The light variant hides selected helmet and pouch meshes and tints existing PBR materials. The skinned cap, procedural twill texture and sleeve markings are original FORSAKEN additions in src/rangeTeams.ts.

## V0.6.6 · Range weapon models

All four new assets are CC0 1.0. The original sources are linked in public/range/LICENSE.txt. Blender 4.3.2 was used offline with script auto-execution disabled. Static, triangulated GLBs contain their own texture maps. Each weapon uses one mesh and one material. Origin is the right-hand grip, barrel points along positive Z, units are metres.

| File | Source | Conversion |
|---|---|---|
| service.glb | [Poly Haven Service Pistol](https://polyhaven.com/a/service_pistol) | 1K glTF, variant A with magazine, removed spare objects |
| m4.glb | [M4A1 Assault Rifle](https://opengameart.org/content/m4a1-assault-rifle), 3DModelsCC0 via nisu | Combined FBX parts, assigned supplied color, normal, metal and roughness maps |
| akm.glb | [AKM](https://opengameart.org/content/akm), LonesomeDucky | Packed Blender materials reduced to 1K, scaled by 0.94 for the shoulder pose |
| pump.glb | [Lightning Pump Action Rifle](https://opengameart.org/content/lightning-pump-action-rifle), LonesomeDucky | Static mesh from the GLB, 1K maps, omitted rig and helper |

The existing Poly Haven rifle in public/study/walnut.glb is reused directly.

## V0.6.7 · Glock 18

[High Poly Glock-18](https://opengameart.org/content/high-poly-glock-18-no-textures) by locarem is released under [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Original Glock_HighPoly.obj SHA-256 is 5437aa4cbacfb9838c2ff06cabb13ccf68779ce8af4652a1672923772f35d089. FORSAKEN adds a reflex sight, light, extended magazine, UV mapping and original PBR textures. The static, single-material GLB replaces service.glb in the first slot. The equipped silhouette is intentionally larger for the range and is an artistic interpretation.

## V0.6.9 · Range movements

The existing CC0 Glock, M4A1, AKM and Lightning GLBs now split the magazine or sliding fore-end into a second node called SlidePart. Both meshes reuse the original UVs, vertex buffers and materials. The Poly Haven rifle uses its original bolt nodes. The patrol pack uses a resized rear pouch from DanlyVostok's credited soldier mesh with new spine weights. The original soldier GLB is unchanged. No new third-party assets.

## V0.6.9a · Shoulder contact

No new assets. The four pad centres in src/rangeWeapons.ts are measured in metres in the existing weapon mount frame, including the study rifle's placement transform. The range still uses the original GLBs and animation.

## V0.7.0 β · Factory

The beta reuses the range soldier, team gear, five guns and local factory textures. Credits and model licenses are linked from beta.html via public/range/LICENSE.txt. First-person sleeves use a subset of the existing jacket triangles. The audio is generated locally with Web Audio. No new external assets.
