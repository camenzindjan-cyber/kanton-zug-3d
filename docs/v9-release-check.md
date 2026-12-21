# V9 diagnostic release check — 2026-12-21

Branch: `work/zug3d-v9`. Build commit `7a960a89ce24e4786ad3d539ef872db59907798e`.

Verified: [CI run 50725027588](https://github.com/camenzindjan-cyber/kanton-zug-3d/actions/runs/50725027588), three workflows successful. ZIP artifact 17405793620; inner ZIP SHA256 `2e23db388ef17f1ca92886029f961fe347ecd8bbaa02a3c310df78132a5d9b92`.

Chromium software WebGL mobile emulation 390x844 DPR2: readiness 445 ms, interaction render rate 12.561857632280168/s (not display FPS), JS heap 53593644 bytes (not total RAM). LOD/cache assertions passed. Local routed dependencies; not public hosting latency.

Release remains blocked pending extracted ZIP browser smoke test, actual iPhone test, hosted dependency check and visual review. Five candidate repairs remain opt-in, no production adoption. V8 and main remain unchanged. Rollback: use previous V8 diagnostic build or disable all overlays. No publication authorized by this record.
