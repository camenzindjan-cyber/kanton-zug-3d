# V9.7.1 Mobile QA — 2026-12-21

Branch: work/zug3d-v9. No change to main, V8 or measurement geometry.
Reference: ZUG3D-V9.7.1-MOBILE-TEST.zip (SHA256 edc9cd66b3e8e994f91f354e8d305403a61e33ddeb4da12698d446ad4b16a3e2).
- Four mobile source files verified byte-for-byte; complete extracted file inventory has 116 entries.
- GitHub run 50855588288: reconstruction and module syntax checks passed. Browser step failed before browser launch: Microsoft Ubuntu apt feed HTTP 403.
- Commit b0ab7d1a9b721599bb63411cfd50fc67fcebe2ce disables only the unrelated Microsoft feed on the disposable runner; retry pending.
- Local integrity: 101 terrain payloads match size and SHA256; positions.bin SHA256 matches index, 3459 buildings and 271570 triangles. No full building topology scan implied.
- Five candidates: exact float32 edge/degeneracy checks passed, results in v9-mobile-candidate-topology.json. No automatic repairs adopted. Six blocked candidates remain isolated.
- Physical iPhone/Android tests of this version and visual/intersection checks remain outstanding. Release is not approved.
- Rebuild currently depends on a pinned GitHub Actions artifact; archive a durable source before that artifact expires.
