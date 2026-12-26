# Twilight and weapon switching

The starting point was 4d0873f. Chromium with software WebGL rendered the following 844 × 390 views. The capture test advances the gameplay frame manually with MSAA disabled. This verifies settings, shader compilation and input behavior. It does not establish a playable frame rate or physical Safari stability.

| Preset | Desktop buffer | Desktop shadow / mirror | Touch buffer | Touch shadow / mirror |
| --- | --- | --- | --- | --- |
| [Low](dusk-pc-Low.png) | 590 × 273 | Off / Off | 590 × 273 | Off / Off |
| [Medium](dusk-pc-Medium.png) | 692 × 319 | 768 / Off | 692 × 319 | 768 / Off |
| [High](dusk-pc-High.png) | 1181 × 546 | 2048 / 384 | 1055 × 487 | 1536 / 192 |
| [Ultra](dusk-pc-Ultra.png) | 1688 × 780 | 4096 / 768 | 1434 × 663 | 2048 / 384 |

Both test runs completed with clean WebGL checks. The touch run tapped Swap from MP5 to [STEN](dusk-sten.png) and back. Both runs switched by keyboard and verified that a rapid double request during reload returned to the original weapon with 7 rounds and 99 in reserve. Pausing during the lowering phase cancelled the swap. A separate real-time test on the starting version also switched normally with taps and the keyboard. The earlier report did not specify the exact failed swap sequence.

Aray's first-person material now takes luminance detail from the supplied texture and uses a neutral matte response. The normal and roughness maps remain active. The sky uses a single reusable cloud texture with additional layers and directional shading on higher tiers. The sky and ocean share the same cloud field.
