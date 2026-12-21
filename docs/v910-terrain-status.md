# V9.10 native-center overview | 2026-12-21
Branch work/zug3d-v9, isolated test build; V9.9 rollback.
- Hash-verified V9.9 base: changed index.html and v8-streaming.mjs only, added exact derived terrain/overview-centers.bin (20,000 bytes, SHA256 cc1246616fb4d0f0ce2e14fbbdf0f902ec0b38d2c0918671feb71e9311d6d415); 116 other files unchanged. Existing measured building and terrain buffers untouched.
- Native center fans only in unsplit coarse cells; unchanged outer edges, exact native elevation, unchanged finer-cell indices and all base positions. Optional center file verified by SHA and bounded 2.5s fetch; absent/corrupt/timeout -> baseline terrain with explicit diagnostics. Cache cap unchanged.
- Local Node v24.24.0: syntax checks, 16 builds (4 centers × 4 LODs), 37,405 center checks, 1,496,895 unchanged cells; all 2,500 heights checked against native tiles; 4 failure fallbacks; original profile 5/6 gating and 125 coarse positions passed. Overview 125k -> 130k triangles. No physical FPS/RAM claims.
- Local ZIP CRC, 120 entries, root index, all runtime hashes passed; SHA256 e340759af1c2271862806f0b48399610c93d5c3a6871dc18f93bf0349e7cf334. Not delivered or released until browser QA.
- Browser regression 50906797909 (in_progress), three profiles with valid/missing/corrupt center file and original profile controls, plus camera LOD/retry/cache. CI gated ZIP artifact after successful checks.
- Next: verify CI, deliver V9.10 test ZIP if green, physical iPhone test. Physical Android deferred; no production release.

## CI confirmation and delivery
- Run 50906797909, job 157140949235: PASS all steps. Desktop Chromium, Pixel 7 Chromium, iPhone 13 WebKit: 130,000 triangle overview, 125,000 fallback on missing and corrupt data, repair profile reset/reload. Both mobile camera LOD, retry, and cache tests passed. Ready times 517ms / 596ms; event-driven render cadence 8.95 / 6.66 invocations/s (not FPS). Chromium JS heap 88,600,048 bytes; WebKit unavailable. Cache 36 tiles / 9 MB. Physical performance not measured.
- CI ZIP artifact 17481649677; browser report 17481784414. Delivered private ZIP byte-identical to CI (SHA256 e340759af1c2271862806f0b48399610c93d5c3a6871dc18f93bf0349e7cf334). Root index, CRC confirmed. No publication.
- Next: physical iPhone test; Android deferred. V9.9 rollback preserved.

## Physical iPhone feedback — 2026-12-21
User confirmed V9.10 launches and renders on iPhone/itch.io, but reports lag while moving map. No measured physical FPS or RAM. V9.10 functional test user-confirmed; performance not accepted. Android physical test remains deferred. Next: V9.10.1 mobile motion quality and deferred terrain updates; original geometry protected.
