# Weapon integration and recovery

The baseline is commit `8a82274b16e827d299528d43c18a51c46104fe61` on local branch `recovery/8a82274`. Run `git worktree add ../Mw19-original recovery/8a82274` to open it alongside this checkout. The previous STEN is in that tree.

## Running and packaging

Serve the project over HTTP with `python -m http.server 8081 --bind 127.0.0.1`. Open http://127.0.0.1:8081. The static release is built with `python tools/build.py`. Extract dist.zip into the web root. The script validates JS syntax and GLB headers and packages the runtime assets. Three.js r128 and its matching loaders, exporter, utility and license are under vendor.

Run `node tests/registry.cjs` from the root for geometry and storage checks. With the server running, Python Playwright and /usr/bin/chromium installed, run `python tests/browser.py`. This Chromium test suppresses the iframe's decorative frame callback to reduce software GPU contention. It drives Gunsmith handlers directly, so it does not establish physical touch or pointer-lock behavior.

## Integration points

1. Inspect the GLB before importing it under models. Check units, root transforms, pivots, animated nodes, atlas alpha, lenses, collision between variants, helper geometry, skins and clips. Keep distinct attachment options out of the base scene. Use WeaponAssets.load with the filename stem and add active assets to the keep set in mount. Cached scenes are immutable. Borrow geometry, clone materials, and dispose generated maps when replacing a group.
2. Add weapon data beside MP5 and STEN in js/gunsmith.js. The legacy simulator references WEAPONS.mp5 directly. The use function copies the chosen stats into that live object. Add the weapon ID to Loadouts.read, the primary menu and swap order. The existing two-weapon selection logic still needs generalization for a third gun.
3. Define a receiver assembly next to sten. Both the first-person bone and world preview receive the same receiver-space transforms. The game frame uses meters with +Z toward the muzzle. Provide explicit magazine and sight transforms. Derive the camera offset relative to the reference sight, not the visual center of the whole GLB.
4. Register categories and option IDs in js/attachments.js. Each row gives ID, display name, asset stem, game effects, and optional single component node. Update compatibility, mounting offsets and per-model turns. Check the actual GLTFLoader names, including whitespace normalization. A replacement must hide the original in both views. No Stock is MP5-only. The STEN stock shares Body_LP with the receiver and barrel.
5. Set material exclusions in Finish.apply. Preserve glass and normals. Factory keeps the original base maps. ID 6 is an original purple-and-gold Royal finish, separate from the Royal character. Keep skin IDs stable.
6. Add motion under WeaponMotion in js/weapon-runtime.js and connect it to animateVM and draw in js/part2.js. Check grip targets in receiver space, time-normalized magazine motion and cancellation during weapon changes. MP5_SRC supplies Take, Shoot and Reload. MP5_NEW has five meshes and no clips. The STEN uses the held rig pose and procedural offsets. There is no native STEN hand animation in the supplied file.
7. Test fresh and migrated saves, all three lobby slots, cancel and save, both match swaps, reload interruption, ADS, map resets, and repeated menu openings. Inspect the lenses and hands in the live camera. Monitor all renderer contexts and the JS heap during a real-device endurance run.

## STEN asset notes

The supplied file has 44 nodes, 21 meshes, two material sets, eight 1024-square images and no clips. The two root rotations cancel. The muzzle faces local -Z. The magazine extends along local -X. Mesh node 35 is under Magazine_LP_Cylinder.013. Node 33 is the bullet stopper. The adapter, magazine housing, screws and release stay on the receiver. No second magazine, interchangeable stock or scope was found. The original BLEND flags on both steel materials caused depth sorting and finish exclusion problems. Their base alpha ranges are 192–255 and 186–255. The renderer treats these two materials as opaque.

## Save model

The lobby selects a slot. Loadouts reads a detached draft from weaponSlots, migrating legacy gunsmith and lobby settings. Save commits the selected primary, weapon-specific options, finish and fit adjustments. Back discards the draft. A match swap uses transient ammunition and never promotes the secondary to saved primary. Use 2 or the on-screen swap control. Q belongs to Stim. Rebirth downloads on selection. Frame-limit controls remain in the original settings.

## Second pass

The pre-overhaul checkpoint is `recovery/e80d3a7`. Run `git worktree add ../Mw19-before-bench recovery/e80d3a7` to inspect the previous build. Fresh profiles use Aray and a factory finish. Existing operator selections persist independently of finishes.

The new layout lives in js/bench.js. Keep data-k commands synchronized with the dispatcher in js/gunsmith.js. The live assembly, loadout image and held lobby copy share mounted geometry. Keep the receiver origin stable when changing accessories. Derive mount faces from transformed vertices. Check both cameras with the final finish applied. Do not reuse a PMREM output across WebGL contexts.

The supplied 1P87 uses a single material. WeaponAssets.prepare splits faces 3148 through 3151 into a transparent pane before caching the model. If the asset is re-exported, check the index buffer again and update tests/registry.cjs. Prefer named lens geometry on future imports.

### Browser checks

Run each script from the repository root with Python Playwright and /usr/bin/chromium. Each starts a temporary loopback server. Run sequentially on software rendering.

- `python tests/recovery.py` injects missing model and optic responses, checks fallback, then restores the routes and retries match entry.
- `python tests/handling.py` steps the first-person controller, saves isolated STEN poses and sight pictures under /tmp, switches weapons and mounts the registered MP5 options. The flat background isolates the viewmodel.
- `python tests/bench.py` invokes Gunsmith actions at two viewport sizes, waits for the optic thumbnails, saves the STEN, then discards a reset.
- `python tests/touch.py` uses Playwright taps to switch slots, save and reload the page.

The harness suppresses the decorative lobby frame callback. The handling and recovery scripts also control gameplay frames. These runs cannot measure sustained FPS, full lobby animation, hardware memory pressure or Safari compatibility.
