# Mw19

The project is a static WebGL FPS built with the vendored Three.js r128. Serve the repository root over HTTP or HTTPS. No JavaScript bundler or CDN is required.

```sh
python -m http.server 8080
```

Choose a level under **Play → Game Setup**. Foundry Yard and Rebirth share the same game and renderer. The loader fetches both maps on startup. A failed island request leaves Foundry playable. Changes take effect before the next match without a page refresh.

## Weapon switching

Use **Swap** on touch or press **2** on the keyboard or numeric keypad. One follow-up swap can wait while the gun is changing or equipment is in use. Pausing clears the pending request. Each weapon retains its own ammunition for the match. Changing weapons during a reload cancels that reload.

## Graphics

The Graphics page controls the gameplay renderer. Low, Medium, High and Ultra provide progressively larger resolution, shadow, surface and vegetation budgets. The Custom option holds individual overrides. Choosing a named preset resets those overrides. The frame limit, resolution percentage and WebGL antialias selection are independent. MSAA requires the next page launch. Unlimited lets the browser schedule frames at the available refresh rate.

Adaptive resolution is enabled by default for touch hardware. It uses windows of at least four seconds and forty frames. Recovery needs three good windows. It never adjusts movement or animation timing. High and Ultra remain selectable on touch hardware.

Both playable levels share a twilight sky. The cloud field is generated once. Higher environmental detail adds wisps, edge detail and cloud shading towards the sun. Aray uses a matte white finish for her first-person arms with the supplied normal and roughness textures.

| Tier | Recommended use | Desktop shadow edge | Desktop pixel budget | Touch shadow edge | Touch pixel budget |
| --- | --- | ---: | ---: | ---: | ---: |
| Low | Older devices | Off | 1.2 MP | Off | 0.7 MP |
| Medium | Balanced play | 768 | 2.4 MP | 768 | 1.25 MP |
| High | Detailed desktop rendering | 2048 | 4.7 MP | 1536 | 1.9 MP |
| Ultra | Powerful PCs | 4096 | 8.4 MP | 2048 | 2.6 MP |

Pixel budgets are upper bounds. The viewport, resolution slider, adaptive resolution and GPU limits can reduce the actual size.

The warehouse lobby has a separate renderer. The weapon preview renderer is shared across Gunsmith sessions. These contexts have independent resource counts.

## Debugging

- In the main page console, inspect `Quality.active` for the effective settings and `Quality.history` for up to 60 five-second game samples and context events. The draw and triangle counts are for the main camera pass. Three.js resource counters belong to the gameplay context.
- `localStorage['render.last']` retains the last periodic or context event sample. `localStorage['render.failure']` retains a recent uncaught error or rejection if one occurred. The diagnostics stay on the device. A browser process kill may leave no JavaScript error.
- Inspect `MAP.lodCount` to check distant mesh availability. The current island has 315 reduced groups. On a missing or corrupt optional index file, loading falls back to the original geometry.
- `js/map.js` owns the island grid, collision cache, draw groups and LOD selection. `js/quality.js` owns preset resolution and diagnostics. `js/ground.js` and `js/impacts.js` handle instanced vegetation and pooled effects. `js/part3.js` assembles levels and the game render passes. The lobby is embedded in `js/part4.js`.
- See [weapon integration](WEAPONS.md) and [twilight and swap verification](qa/twilight/README.md) and the [earlier engine measurements](qa/engine/REPORT.md).

## Build and verification

```sh
python tools/build.py
unzip -tq dist.zip
node tests/registry.cjs
node tests/quality.cjs
node tests/collision.cjs
```

The browser tests require Python Playwright and Chromium at /usr/bin/chromium. Each launches a temporary local server. Run the benchmarks individually on an idle host.

```sh
python tests/maps.py
python tests/graphics.py
python tests/twilight.py
python tests/twilight.py --desktop
python tests/menu.py
python tests/handling.py
python tests/bench.py
python tests/recovery.py
python tests/touch.py
python tests/soak.py 1800
python tests/render.py after 100
```

To regenerate the optional distance indices, install meshoptimizer 0.23.0 in an external build directory and run `NODE_PATH=/path/to/node_modules node tools/lod.cjs`. The checked-in binary is sufficient to run and package the game. Rerun the build validation and collision tests after changing the island asset. The runtime and export tool assume the supplied island's identity transforms, surface IDs and 32 metre grouping.
