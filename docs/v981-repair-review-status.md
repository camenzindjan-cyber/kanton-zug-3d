# V9.8.1 decision gate — 2026-12-21
Branch work/zug3d-v9; no runtime changes, no adoption, no release.
- Verified original pilot ZIP SHA256 8526e85f9cbf59442a72a0b09516422d469a2a677f26cd4d326832f031fbed29; Building_solid EPSG:2056. All 11 inspected source meshes mapped byte-for-byte to their actual Float32 render buffer slices.
- Re-ran exact triangle audits (35 self-tests) on source and display coordinates: nine candidates pass degeneracy, open/nonmanifold edges, winding consistency, vertex links and triangle intersection checks at both precisions. This does not establish semantic correctness or outward orientation.
- Five exact-support candidates 1135, 1179, 1519, 1830, 3135: re-derived selected operations from original WKB, matched candidate hashes, no new vertices or displaced measurements. All 50 matched 760x640 CPU raster view pairs (8 oblique exterior + top/bottom per FID) returned zero differing silhouette and RGB pixels. CPU raster result, not WebGL lighting or physical validation. Eligible for separate review/profile; not adopted.
- Four 129, 1871, 2741, 3124: pass topology but omit unique original surface, still blocked for adoption without explicit approval. Previous bounds unchanged.
- 1727 and 3313: no passing candidate; remain blocked.
- Scripts and JSON reports: tools/v981-repair-gate.py, tools/v981-review-views.py, docs/v981-repair-gate-report.json, docs/v981-review-views-report.json.
- Next: separate reversible test profile with only the five exact-support candidates; preserve original default until approved, regression-test on desktop/mobile profiles. Physical Android deferred per user; original V9.8.1 remains rollback.
