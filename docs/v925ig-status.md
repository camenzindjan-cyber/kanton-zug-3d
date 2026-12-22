# V9.25-I-G – Full visual coverage

2026-12-22 · work/zug3d-v9 · rollback diagnostic V9.25-I-B unchanged; pre-I-G commit 0ad17792e99171a30c8cbac1db8e45eeb389c9fa.

CI run 51142839554, job 157942837934 SUCCESS. Chromium desktop and WebKit iPhone XR emulation: 371 visual chunks, 24708 objects, exact decoded positions/indices/translations, 43240596 bytes of visual position/normal/index arrays (not total RAM or GPU allocation). 3140 local collision objects at initial view. Building pixel contribution 3788 / 5315. Wall sweep, missing coverage guard, injected collision rejection rollback, transition and disposal passed. Zero final WebGL errors; 371/371 building meshes disposed. No source geometry changes. No physical device or FPS measurement. Release blocked.

Next: measure representative overview and near-camera frame times, loading time and available memory metrics; verify actual ground-mode entry and movement; optimize only measured bottlenecks. Preserve original buffers and four boundary objects.
