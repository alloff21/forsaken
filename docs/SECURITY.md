# Security and V0.2.0 review
Scope: main.ts, map.ts, session.ts, style.css, index.html, package.json, build workflow and new map code. Manual source inspection, not a penetration test.
Current threats: malicious dependencies, compromised CI, XSS, external resource requests, local dev server exposure, future multiplayer trust boundaries.
Changes: restrict input keys and quality values; finite mouse checks; production CSP and no-referrer; dev server loopback; least privilege deployment token; checkout credentials disabled; pinned previously observed action SHAs; npm audit gate for high/critical vulnerabilities; ignore install scripts.
Remaining: lockfile and npm ci; pin deploy action after verification; review transitive dependencies and audit results; test CSP and browser runtime; GitHub Pages does not allow arbitrary response security headers via project files, so frame-ancestors cannot be enforced via meta CSP. No backend/accounts/network gameplay yet; client code is not trusted for future multiplayer. Never store secrets in client. No guarantee of absence of vulnerabilities.
V0.2.0: initial geometry pass, recessed decorative window panels (not openings), mezzanine/ramp, props and rail wagons. No underground area yet. No photorealistic assets yet. Movement parameters unchanged. Test entry routes, ramp, collision, jump and FPS on M3.

## V0.2.1
Reviewed new procedural map changes: bounded loops, static geometry only, no external assets, no new dependencies, no new DOM sinks or network interfaces. Existing CSP and npm audit gate retained. User reported all seven V0.2.0 gameplay checks passed. New geometry requires collision and performance testing. Lockfile and full action pinning remain open.

## V0.2.2
User confirmed eight V0.2.1 checks. New materials use seven bounded 512x512 in-memory canvas textures; no external assets, URLs, network requests or dependencies. Vegetation uses 240 non-colliding instances. Existing CSP and npm audit gate retained. Manual inspection only; runtime, build and GPU performance pending. Lockfile and full action pinning remain open.

## V0.2.3
V0.2.2 user tests: seven confirmed, metal/rust and vegetation unconfirmed. Updated existing bounded texture generation and replaced cone props with opaque batched grass geometry. No new dependencies, permissions, external resources, DOM sinks or network requests. Existing CSP and npm audit gate retained. Manual review only; compile, browser and GPU performance pending. Lockfile and full action pinning remain open.

## V0.2.4
Manual review: fixed asset allowlist, HTTPS-only exact hosts, no redirects, time/size limits, JPG magic, source MD5 and byte count checks, local SHA-256 manifest. No runtime third-party calls or CSP relaxation. Upstream metadata and bytes are controlled by same provider; hashes are not independent provenance or immutability guarantees. Pin reviewed asset hashes and dependencies before production. Existing audit gate retained. No browser/GPU test yet.

## V0.2.5
Reviewed bounded deterministic grass geometry, static facade geometry and material routing. No new dependencies, permissions, external domains or runtime requests. Existing verified asset IDs reused, importer restrictions and audit unchanged. Browser visual and performance checks pending. Independent asset hash pins and dependency lockfile remain open.

## V0.2.6
User confirmed 8/10 V0.2.5 tests; ground stripes and natural vegetation remain open. Manual review of bounded grass loops, fixed asset ID, same-origin texture paths, diagnostic checkbox and shadow changes. No new domains, dependencies, permissions, or CSP changes. CI audit and asset verification retained; runtime performance not yet verified. Lockfile and independent asset pins remain open.

## V0.2.7
User confirmed stripes resolved and 5/8 tests passed. Reviewed bounded 1024 canvas blending, fixed same-origin image paths, bounded vegetation loops and existing asset allowlist. No new dependencies, permissions, external domains or CSP changes. CI audit retained. Browser visual quality/performance and independent asset pinning remain unverified.

## V0.2.8
Manual source review: new Babylon glTF loader dependency (CI npm audit required); model import restricts sources, sizes, digests, local paths and extension allowlist; no CSP changes or runtime third-party calls. Remaining: independently pin hashes and lock dependencies, validate decoded mesh/texture complexity and test runtime. No penetration test performed.

## V0.2.9
Manual review: fixed shader source, bounded mesh (10769 vertices), bounded debris/vegetation loops and same-origin assets. No dynamic shader text from users, new dependencies, permissions, external domains or CSP changes. Existing CI audit retained. GPU compilation, visual/physics regression and FPS require browser testing. Lockfile and independent asset pinning remain open.

Pilot follow-up: preserved existing main history, clipped terrain from hall interior, added visual substrate and moved initial spawn to pilot road. No permission or dependency changes. Browser shader and collision validation pending.

## V0.2.10
Manual source review: fixed local shader and texture references, bounded brick geometry and scatter, bounded 512 reflection target with fixed render list. No new dependencies, permissions, domains or CSP changes. Existing CI audit and asset verification retained. GPU compilation, reflection correctness and performance unverified. Dependency lockfile, independently pinned asset hashes and full penetration testing remain open.

## V0.2.11
Experimental local SPLAT lab: fixed 32-byte records, 64 MiB cap, finite coordinate/scale checks, local File only, no remote URL input, textContent diagnostics, separate scene and disposal. No new dependencies or CSP permissions. Untrusted binary parser and GPU memory usage remain risks; use trusted files only. No penetration test; CI audit and browser GPU validation pending.

## V0.2.12
Retired experimental binary importer and UI. Reviewed fixed world-space shader, existing same-origin texture names, bounded deterministic grass tiles (max 25 tiles, 1000 candidates and five blades each), disposal beyond near range, static debris parameters. No new dependencies, permissions, external domains or CSP changes. CI audit retained. Manual change review only; compile, GPU performance and complete security audit pending. Existing lockfile and hash pinning work remains open.

## V0.2.13
Reviewed changed shaders, fixed procedural texture generation (64x128 grain and 512x512 shared coverage), bounded 6400 candidates per 8m tile, 3 instanced templates, maximum 25 active candidate tiles, one new tile per six frames, no network inputs or new dependencies. Existing CSP, asset verification and CI npm audit retained. GPU load, compile and browser regression not yet verified. Full penetration test and dependency/hash pinning remain open.

## V0.2.14
Manual change review: static bounded full-map turf generation, no camera-triggered allocations, deterministic 25cm cells (max 1,982,464 candidates), fixed stencil text, grouped static industrial meshes, no new dependencies, permissions, external domains or CSP changes. CI audit retained. High startup/GPU memory and frame-time risk remains; browser test required. Existing lockfile, independent asset pins and full penetration test remain open.

## V0.2.15
Manual change review: static bounded full-map turf (max 3,097,600 candidates), fixed geometry, fixed CC0 model IDs, existing verified importer host/path/hash/type controls; selected textures up to 2K with 16 MiB per JPG cap. Optional assets rejected individually on validation failures, no CSP/permissions/dependency changes. No new user inputs or runtime third-party calls. GPU load, optional asset availability, browser runtime, full code security audit and penetration testing unverified; npm audit gate remains. Independent asset pins and lockfile remain open.

## V0.2.16
Reviewed client entry points and source tree for external requests, DOM injection, dynamic execution and storage, plus asset importer, package scripts, CSP and Pages workflow. The new atlas and room layouts use bounded local data. Fixed Poly Haven IDs only. Added the optional glTF material property KHR_materials_emissive_strength for the pipe lamp. Existing host, redirect, length, format, digest, path and required-extension restrictions remain. No permission, dependency or CSP expansion. Local importer verified 154 files. TypeScript and production build passed. npm audit --audit-level=high found zero vulnerabilities with a temporary lock generated from this package manifest.

Outstanding risks include decoded model/texture resource costs, upstream metadata as the integrity authority, dependency ranges without a committed lock, and deploy-pages pinned to a major tag. The CSP blocks dev style injection under Vite. Verify styles with the production preview. This was a targeted source review and dependency check, not a penetration test.

## V0.2.17
Checked the source tree for DOM and dynamic execution sinks, external I/O, storage and asset paths. Reviewed the new shaders, geometry batching, image inputs and existing package and workflow settings. The HDR download has a 2 MiB limit and pinned SHA-256, with the existing HTTPS allowlist and redirect rejection. No new runtime domains, permissions or dependencies. The shade texture is bounded at 2048². Shrubs use the existing glTF importer. The client loads files from its own origin. npm audit --audit-level=high returned zero vulnerabilities against a fresh temporary lock. Remaining concerns include GPU memory for larger textures, dependency version drift, and no independent pins for most source assets. No penetration test performed.

## V0.2.18
Reviewed the fixed-step controller change and rechecked source and importer I/O, DOM sinks, package and deployment changes. The guard uses local collision data after movement and jump processing. No new inputs, package versions, permissions, CSP or asset source changes. Production build passed. npm audit --audit-level=high found zero vulnerabilities with a temporary lock for the unchanged dependencies. Previously listed supply-chain risks remain.

## V0.3.0
Reviewed client entry points, DOM, storage, asset requests and package and deployment settings. New mode and side controls select fixed values. Difficulty options come from a fixed local table. Labels and errors use textContent. No remote participants, arbitrary markup, new runtime domains, saved preferences, permissions, dependencies or CSP changes. The nine animated figures are allocated once and reused. The client owns the simulation only for local practice. Future multiplayer still requires server authority. Session tests and the production build passed. npm audit --audit-level=high found zero vulnerabilities with a temporary lock. Existing asset, package pinning and performance risks remain.

## V0.3.1
Reviewed client inputs, DOM operations, storage, asset loading, dependencies and deployment configuration. Contact checks use fixed local positions and a bounded roster. No new permissions, network requests, dependencies or CSP changes. The development server's inline style injection remains blocked by CSP. The production build and nine session tests passed. npm audit --audit-level=high found zero vulnerabilities with a temporary lock. Existing supply chain and client authority risks remain.

## V0.3.2
Reviewed client input, DOM writes, timing, pointer lock, asset requests, dependencies and workflow permissions. The clock uses performance.now and only runs during local training with pointer lock. Results use textContent and stay in memory. No new network access, storage, permissions, dependencies or CSP changes. npm audit --audit-level=high found zero vulnerabilities with a temporary lock. Timings and distances are client-controlled and unsuitable for authoritative multiplayer scoring. Unpinned dependency ranges and the large client bundle remain.

## V0.4.0
Reviewed client controls, DOM output, scene selection, simulation, asset handling, dependencies and workflow permissions. Mouse events apply only during a local round. Health and scores come from a fixed ten-member roster and labels use textContent. Ten reusable lines bound the effect pool. No new dependencies, remote requests, storage, permissions, secrets or CSP changes. npm audit --audit-level=high found zero vulnerabilities with a temporary lock. The build passed with a large bundle warning. Client results remain untrusted for any future networked matches. Existing unpinned package ranges and deployment action remain supply chain risks.

## V0.4.1
Reviewed input and pointer lock, scene metadata and mesh selection, DOM writes, client state, asset loading, dependencies and deployment configuration. Zone labels and damage values are local constants. Timers use the existing render loop. The reused player figure adds a bounded set of meshes. No additional privileges, network endpoints, dependencies, storage or CSP changes. npm audit --audit-level=high reported zero vulnerabilities with a temporary lock. The production build still warns about bundle size. Unpinned dependency ranges and client-side scoring remain unsuitable for authoritative networked matches.

## V0.5.0
Reviewed client controls, DOM output, scene data, navigation, storage, asset loading, dependencies and workflow permissions. The local grid uses 181 × 181 cells with fixed typed arrays for route queries. Input comes from scene collision bounds, local positions and fixed difficulty options. No new dependencies, permissions, remote services, browser storage or CSP changes. npm audit --audit-level=high found zero vulnerabilities with a temporary lock. The production build still warns about bundle size. Existing unpinned package ranges and client authority risks remain.

## V0.5.7
Reviewed the client entry points, game controls, scene selection, DOM and storage access, asset downloads, package scripts and deployment permissions. Map locations are clamped to the yard. Loadout choices are fixed, order input is local, and all user-visible data uses textContent or canvas drawing. Local Web Audio starts on interaction. No new dependencies, runtime external services, permissions, storage, dynamic code execution or CSP exceptions. A local favicon replaces the browser's default missing icon. No private references are included in the repository. npm audit --audit-level=high found zero vulnerabilities with a temporary lock. Existing non-pinned package ranges, client authority, the deployment action version tag and the large JS bundle remain risks. The known Vite development-only style injection warning remains. Production uses an external stylesheet.

## V0.5.15

Reviewed client and lab entry points, DOM, URL and storage access, matching and physics code, map and model loaders, build-time download restrictions, npm scripts and deployment permissions. Rechecked dynamic execution, HTML injection and network sinks across src and scripts. All new interface text uses textContent, Option, or canvas. Radio paths use one of five local numeric order IDs. Mesh data is bundled numeric JSON. Only the signed Debian archive packages verified against the package index were used for offline speech generation. No runtime external calls, client secrets, storage, permissions, dependencies or CSP exceptions were added. The roster has at most ten participants. Contact and footprint pools, solver duration and frame samples are bounded.

A fresh temporary package lock and npm audit --audit-level=high returned zero vulnerabilities. Production build passes with a large chunk warning. The existing Vite dev CSS injection conflicts with the self-only CSP in the development harness. Production uses a separate stylesheet. Floating npm versions, an unpinned deployment action tag, upstream asset availability, client authority and the large client bundle remain risks.

## V0.6.0 standalone visual study

Reviewed both Vite entries, source code including input, UI and loaders, offline Blender conversion scripts, npm tasks, deployment configuration and bundled model metadata. No extra runtime services, scripts from third parties, credentials, browser storage or changes to workflow permissions or CSP. The credits use ordinary links. Model paths are fixed. Four binary GLB tests check lengths and reject external URI references in buffers or images. The source .blend was opened in Blender with automatic script execution disabled. Blender is only needed for offline re-export. Existing build-time Poly Haven download checks remain enabled. A fresh temporary package lock with npm audit --audit-level=high returned zero vulnerabilities. Large assets and GPU memory pressure remain risks, as do floating npm ranges and the Pages action version tag. No private reference materials are included.

## V0.6.1 movement study

Reviewed both application entries, input and rendering paths, local asset loading, Blender scripts, dependency configuration and Pages workflow. The new joint solver consumes local rig data and bounded render deltas. GLB tests verify embedded buffers and images. No new network destinations, persistence, dynamic script evaluation, dependencies, CSP or workflow permission changes. A temporary lock generated with install scripts disabled and npm audit --audit-level=high reported zero known vulnerabilities. Production build passed with the existing chunk size warning. Residual risks include parsing binary model data, dependency resolution without a tracked lock and the version-tagged Pages deploy action.

## V0.6.2 · movement and textiles

Reviewed both site entry points and CSP, game and study input, rendering and loading code, offline preparation, build dependencies, asset fetcher and Pages workflow. No new runtime requests, executable downloads, dynamic HTML, storage, CI permissions or dependencies. Textile maps are generated offline with Blender's bundled NumPy. The GLB regression checks cover embedded images, buffers and material factors. A fresh temporary dependency resolution with install scripts disabled and npm audit --audit-level=high found zero known vulnerabilities. Binary parsing, rebuilds without a committed lockfile and the deploy action referenced by major version remain risks.

## V0.6.3 · local equipment range

Reviewed the three Vite entry points, CSP and DOM handling, asset loaders, npm scripts, build and Pages workflow. The new page uses fixed local asset URLs, no persistent storage or remote downloads, and retains the existing restrictive CSP. Tests verify that the supplied model embeds its images and buffers and includes the expected rig. No new dependencies or CI permissions. Temporary lock resolution with install scripts disabled and npm audit --audit-level=high returned zero vulnerabilities. Binary asset parsing, the unlocked dependency graph, the version-tagged deploy action and large browser bundles remain risks.

## V0.6.4 · Оружейный полигон

Проверены изменения поз, управления камерой и тестов. Новых зависимостей, сетевых запросов во время игры и изменений CSP нет. Внешние ссылки на фотографии приведены только в документации. npm audit с временным lock-файлом выявил 0 уязвимостей. Тесты и сборка прошли, Vite предупреждает о размере пакета.

## V0.6.5 · Сравнение команд

Проверены обработчики кнопок и клавиатуры, материалы, загрузка моделей, сетевые вызовы клиента и загрузчика ресурсов, CSP и процесс GitHub Pages. Код шейдера задан в исходниках, внешних параметров у него нет. Зависимости, сетевые источники, права CI и CSP без изменений. npm audit с временным lock-файлом выявил 0 уязвимостей. Vite по-прежнему предупреждает о размере пакета.

## V0.6.6 · Оружие

Проверены пути загрузки, обработчики клавиш и меню, сетевые запросы клиента и сборки, CSP и права GitHub Pages. Модели подготовлены вне приложения с отключённым автозапуском скриптов Blender. В проект добавлены только статические GLB с локальными ресурсами. Тест проверяет отсутствие внешних URI у буферов и изображений. Клиент получает список путей из кода. Новых зависимостей и внешних запросов при запуске игры нет. npm audit с временным lock-файлом выявил 0 уязвимостей. Vite предупреждает о размере пакета.

## V0.6.7 · Glock 18

Проверены загрузка ресурсов, обработчики выбора и камеры, сетевые вызовы исходного кода и загрузчика, CSP и права процесса публикации. Новый статический GLB содержит геометрию и встроенные текстуры. Исходный OBJ и скрипты конвертации в приложение не входят. Внешних запросов и зависимостей не добавлено. npm audit с временным lock-файлом выявил 0 уязвимостей. Сохраняется предупреждение Vite о размере пакета.

## V0.6.9 · Движение и оружие

Проверены загрузка моделей, источники ресурсов и сетевые вызовы в клиенте и скриптах, обработчики клавиатуры и меню, CSP страниц и права публикации в GitHub Actions. Новых источников данных, подключаемых библиотек и разрешений нет. В четырёх локальных GLB разделены группы треугольников, тест проверяет отсутствие внешних URI. Аудит npm с временным lock-файлом выявил 0 известных уязвимостей. Сохраняется предупреждение Vite о размере пакета.

## V0.6.9a · Упор приклада

Проверены изменения расчёта позы, сетевые вызовы и вставка HTML в клиенте и скриптах, CSP трёх страниц и полномочия workflow Pages. Координаты прикладов заданы локально. Новых зависимостей, сетевых запросов и изменений прав нет. Аудит npm с временным lock-файлом выявил 0 уязвимостей. Результат относится к проверенным версиям пакетов.

## V0.7.0 β · Отдельный матч на заводе

Проверены клиентские источники моделей и текстур, обработчики управления, сетевые вызовы, вставка HTML, CSP и права workflow Pages. В бете используются локальные GLB из фиксированного списка. Ограничения CSP совпадают с основной страницей. Внешних вызовов для звука нет. Сборка публикует только dist. Аудит npm во временном каталоге с новым lock-файлом показал 0 уязвимостей. Версии зависимостей при следующей установке могут отличаться.
