# Rendering and stability verification

The recovery point is [b4a7ff8](https://github.com/cool1228/Mw19/tree/b4a7ff8). Engine checkpoints start with 5cfff54 for live maps and lobby buffers, f155b1f for indexed geometry, e22b043 for graphics settings and collision caching, 73fad56 for the validated distance index file and batching, and 73dfd1c for the final ground pass and regression harness.

## Findings

- Repeated lobby draw calls returned GL_INVALID_ENUM. The iframe renderer classified typed arrays from the parent realm incorrectly. The lobby now creates local typed views of shared bytes and owns the geometry it uploads. The MP5 became visible in the test lobby.
- A miss with an infinite-range island ray could keep traversing empty grid cells. The map bounds now constrain the walk. The default Three.js ray test exercises that miss in each level.
- A forced context loss exposed INVALID_OPERATION on texture, framebuffer and renderbuffer deletion after restoration. Release the old reflection target while its context is lost and create a fresh probe after restoration. The gameplay test resumed and rendered with a clean error check.
- The original island expanded 1,304,469 indexed triangles and copied attributes per spatial chunk. Shared vertex attributes, tighter visibility tests, static batching of 192 small cards, and distance-based index selection reduce that work. The island still has full collision detail. The additional compressed index file is 2,532,364 bytes.
- The initial bounded cache prototype would have exceeded its limit in seven six-metre cells. The largest contains 31,187 triangles. The shipped cache follows the player with a one-metre margin. Six test positions matched an exhaustive mesh scan, including dense locations and a near-boundary move.
- Several lobby graphics choices never reached the renderer. Low and Medium suppressed island shadows and ambient occlusion, reflection state also gated occlusion, and the high-quality shader replaced authored roughness with shared noise. Settings now share one model. The viewmodel keeps authored surface maps, uses differentiated MP5 material factors, and eases direct and fill lighting under cover.
- Startup prepares both levels and the selected loadout before the lobby becomes interactive. This costs additional cold-start data for Foundry-only players. The active world is switched in memory. The loader retains a Foundry fallback when Rebirth is unavailable.

These are reproducible errors and pressure sources. The original iPhone browser termination has no captured WebKit crash log. Its cause remains unconfirmed.

## Preset test

Playwright used Chromium with SwiftShader at 844 × 390, touch enabled, MSAA off. The camera was at Rebirth spawn. Draws and triangles cover only the main world pass. Live framebuffer counts cover allocations observed after initialization. They exclude the separate lobby and Gunsmith contexts.

| Preset | Buffer | Shadow edge | Mirror edge | Draws | Triangles | Live framebuffers | Programs |
|---|---:|---:|---:|---:|---:|---:|---:|
| [Low](scene-Low.png) | 590 × 273 | Off | Off | 189 | 288,012 | 0 | 15 |
| Medium | 692 × 319 | 768 | Off | 189 | 288,012 | 1 | 27 |
| [High](scene-High.png) | 1055 × 487 | 1536 | 192 | 189 | 312,668 | 2 | 40 |
| [Ultra](scene-Ultra.png) | 1392 × 643 | 2048 | 384 | 189 | 383,078 | 2 | 48 |
| Low again | 590 × 273 | Off | Off | 189 | 288,012 | 0 | 48 |

Three.js kept previously compiled programs and uploaded geometry available on the return to Low. Shadow and water targets were released. Texture count went from 81 to 79. Geometry count stayed at 498. Low after Ultra can therefore retain more resources than a fresh Low launch.

Rebirth spawn is paved. No grass rendered in that view. In a [separate outdoor view](shore.png), High selected 2,850 visible tufts with fourteen blades per tuft. Density and range fade per cell. No grass casts individual shadows. This is a functional test, not a mobile throughput claim.

## Interaction checks

- All 18 settings rows and adaptive resolution hysteresis passed the settings-model test. The [touch menu](graphics-menu.png) selected Ultra, a custom Medium shadow override, 120 FPS and Unlimited. The custom settings survived reload. The FPS setting only schedules frames the browser makes available.
- Ten Gunsmith openings, camouflage previews and cancellations returned to the Factory MP5 and left no Gunsmith overlay. Preview rendering uses a dedicated reusable context. Gameplay counters alone cannot establish total GPU use across all three contexts.
- The Gunsmith test selected a replacement stock, No Stock, default, STEN, Royal and an optic. Saving and cancelling a later reset preserved the loadout. The touch test switched slots and verified the equipped Royal STEN after reload.
- The registry test covered 37 choices and 26 model files. Handling tests exercised repeated STEN reloads, magazine visibility and ammunition, four swaps, five optics, and clearing all seven attachment categories. Missing STEN and optic requests were injected and recovered. Royal remains optional.
- The build validates script syntax, GLB headers and all 315 reduced index groups. The compressed runtime archive passed an integrity test.

## Limits

This is a software-rendered browser test. There was no physical iPhone, Mobile Safari, thermal, memory-pressure termination or 120 Hz validation. Settings and loadouts persist in browser storage. A killed tab cannot restore a live match. The tests do not exhaustively cover every movement, equipment or background/resume interaction.

The existing map uses low-resolution art and a lightweight Lambert world shader. Ground relief comes from sampling supplied textures, with no changes to walkable heights. Occlusion uses a height field. Atmospheric light uses directional haze. Glow is local to flash and impact effects. Reflections use a prefiltered studio approximation and throttled ocean mirror. There is no new HDR sky capture, screen-space AO, ray-marched volumetric pass, interior mapping, KTX2 conversion or full-screen bloom. The design avoids adding those full-resolution buffers and passes on mobile. Texture quality controls filtering. MSAA takes effect at the next launch.

## Session stability

The Low stress run used Chromium at 480 × 222 with browser MSAA off. It exercised a running game for 1,830 seconds, completed 38 cycles of weapon swaps and firing/reload requests, and made nine lobby returns and map changes. It reached 2,963 world frames. After both levels were used, the main renderer held 400 geometries and 87 textures. Programs alternated between 16 and 17. The sample at 201 seconds reported a JS heap of 206,589,812 bytes and the last sample reported 206,583,042 bytes. Heap samples fluctuate with garbage collection.

This run started on an intermediate build before the LOD file, collision guard band, context disposal and terrain refinements were finalized. It used full island indices, with the lobby animation loop disabled in the test. Its duration applies only to that build. See the [samples](soak.log). Each row records elapsed seconds, world frames, mode, island flag, weapon, resource counts, programs, heap bytes, GL error and the latest sampled world triangles.

The final code passed a separate four-match run with the normal animated lobby, the validated distance indices, one island download and no document reload. It alternated Rebirth and Foundry twice at 844 × 390. After both levels were used, the main context reported 313 geometries, 82 textures and 17 programs on both subsequent entries. The test saw no invalid WebGL draw errors. The [held weapon in the lobby](lobby.png) was rendered using local buffer wrappers.

The tests do not establish an absence of leaks on all paths. Heap counters omit many native and GPU allocations, and an iOS process can exit before an error callback runs.

## Paired performance test

The same tests/render.py harness served the recovery worktree and updated game separately, with no concurrent stress tests. Each ran Chromium SwiftShader at 844 × 390, Rebirth spawn, Medium, default MSAA, fresh storage and the same 692 × 319 internal buffer. The harness skips four initial intervals and measures 100. Screenshots show the same spawn and camera direction. Idle animation phase can differ.

| Metric | [Before](previous.png) | [After](current.png) |
|---|---:|---:|
| Navigation through loading screen | 52.75 s | 35.83 s |
| Average FPS | 0.456 | 0.533 |
| 1% low FPS | 0.286 | 0.340 |
| Mean frame interval | 2,191.64 ms | 1,875.22 ms |
| 95th percentile interval | 2,985.5 ms | 2,366.1 ms |
| Main world render submission | 5.30 ms | 4.00 ms |
| Main camera draws | 290 | 189 |
| Main camera triangles | 659,133 | 288,012 |
| Three.js geometries | 409 | 290 |
| Three.js textures | 82 | 78 |
| Programs | 21 | 16 |
| JS heap sample | 378.0 MB | 208.2 MB |
| Visible geometry attribute and index arrays | 133.0 MB | 43.4 MB |
| Visible material textures, estimated RGBA8 with mipmaps | 128.1 MB | 123.8 MB |
| WebGL error at measurement | 0 | 0 |

Figures are from one paired run on a CPU software rasterizer. The 1% low represents the single longest interval. Submission is the wall time inside the main world render call, including possible driver waits. GPU timer queries produced no samples. Byte estimates count unique visible arrays and textures in the active world and viewmodel. They exclude hidden LOD buffers, other contexts, shadow maps, PMREM, driver storage, framebuffers and browser overhead. The estimates cannot establish peak GPU memory. Startup is local and includes a different readiness check in the update. No 60 or 120 FPS device claim follows from this measurement.
