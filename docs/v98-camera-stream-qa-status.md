# V9.8 camera/streaming QA — 2026-12-21

V9.8-DIAG package unchanged; no new version or geometry edits.
- Local Node v24.24.0 CPU test: 48 terrain builds across 12 centers and four LOD distances, including corners and tile borders. 4,852,880 positions validated against independent native raster samples; 101 blocks validated by hash. Peak tile cache 9,000,000 bytes (36 blocks); 228 tile requests; 939 hits. Median build time 5.96 ms, maximum 68.18 ms, measured locally; not physical-device rendering or total RAM.
- Simulated HTTP and corrupt-payload failures both recovered on third attempt; terminal failure after three attempts verified.
- Script and report: tools/stress-v98-stream.mjs; docs/v98-stream-stress-report.json.
- Separate GitHub workflow run 50874949823: exact package reconstruction passed; browser camera observer, synthetic pointer gestures (test-only capture shim), Chromium trusted CDP touch, four LOD levels, cache limits, deliberately induced HTTP terrain failure and retry, performance measurements. Browser outcome pending.
- User-visible release gate remains closed; physical iPhone and Android checks still outstanding. Do not interpret render invocation rate as physical FPS.
