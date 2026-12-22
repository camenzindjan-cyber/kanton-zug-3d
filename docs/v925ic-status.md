# V9.25-I-C – Source candidate audit

2026-12-22 · work/zug3d-v9 · rollback 15203861bdaef3003b2ebbd983501e7752079ba6.

Implemented and tested: 17 candidates matched exactly to hashed source WKB, stage index, render chunk and orientation-preserving Float32 triangle multiset. CI run 51127765867, job 157890012612 SUCCESS, local 6/6 GDAL tests passed. 16 edge-closed, consistently oriented source meshes (not solid/self-intersection certification); 1 flat zero-height open surface (tile 1131-11 FID 1209, 25 open edges, 12.77634m min vertical terrain clearance). No additional source object within 0.5m padded 3D bbox for any candidate; no exact neighbour links found. This is not evidence of absent physical supports or intended feature type. No geometry changed. Report: v925ic-source-audit.json.

Next: visual/section atlas of measured terrain and source candidates, classify 16 solid-like candidate gaps separately from flat feature, no automatic vertical shift. V9.25-I-B browser run 51125239072 still running at observation; no new browser pass. Physical iPhone and Android pending; Android deferred. Release blocked.
