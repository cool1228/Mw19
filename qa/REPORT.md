# Validation notes

The static build uses the current HTML and unbundled scripts. No deployment or remote branch change is required to run the archive. The recovery branch retains the source used for comparison.

## Evidence

* Node resolved all 37 attachment options. The registry covers 26 GLBs, including individual suppressor subtrees and the isolated PMAG. No Stock has no GLB. Geometry checks also cover migration-independent save isolation across slots.
* Chromium with software WebGL reached the actual game and lobby. The original unthrottled run was very slow on the software GPU. The repeatable test disables the iframe's background frame callback, leaving the game renderer, asset loader, Gunsmith renderer and controls active.
* The 844 × 390 touch-enabled Chromium test selected each registered option via the assembly API and cleared each category. It entered and left Gunsmith repeatedly, toggled No Stock, switched to STEN, changed Royal to Dune and Factory, then returned to Royal. It checked generated material maps, including the RD222 equipped after Royal, and saved the selection.
* The match reported 32 / 180 and Sten Mk II, Royal. A simulated empty magazine refilled to 32 after the reload timer. A swap selected the Factory MP5. Re-entering play restored the saved STEN. See browser.log and the mobile PNGs. The desktop PNGs show an earlier 960 × 480 run.
* Main renderer counters were 38 geometries and 16 textures in the lobby after the option sweep and 64 geometries and 28 textures in the match. These snapshots cover different scenes and exclude the other WebGL contexts. They cannot establish a memory plateau or a device memory budget.

## Remaining checks

Physical iPhone Safari, gesture latency, sustained frame pacing, full-length matches, context-loss recovery, Rebirth traversal, and rapid sprint, slide, inspection and reload interruptions need further testing. The game has a fall reset, with no full player death and respawn loop in this prototype. Individual visual alignment of every combination, including the single-material 1P87 sight, remains unverified. ADS calibration now avoids cutting holes in source geometry. The STEN uses procedural wrist placement with the original finger pose. Finger contacts throughout a reload and stock clipping still need animation review. The existing large embedded script payloads and additional lobby context remain memory costs.

## Touch navigation

A separate Playwright run in tests/touch.py used emulated taps in the lobby iframe at 844 × 390. It selected Weapons, Loadout 2, the primary card, STEN, Finish, Royal and Save. It switched back to the MP5 in Loadout 1, returned to the STEN in Loadout 2 and restored Royal STEN after a full reload. The test exited successfully without page errors. Screenshots reflect the build before the final secondary slot label update. The final label change passed the syntax and packaging checks only.
