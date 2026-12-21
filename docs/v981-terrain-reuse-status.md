# V9.8.1-DIAG | 2026-12-21
Branch: work/zug3d-v9. Experimental display optimization, no release.
- Reuse current terrain geometry only when both native sample axes and LOD band exactly match. Logical target keys continue to update; real LOD changes and nonaligned boundary axes rebuild normally.
- Added meshBuilds and meshReuses counters; no changes to original measurements, building variants, tile loading, mobile camera gestures or cache cap.
- Rebuild from verified 118-file V9.8 diagnostic baseline with tools/optimize-v981.py. Only index.html changes; output SHA256 f57a290f35a6dc81265a661a9987e5fd7a3d1143e64d46ac3ca41b4f9529270a. Rollback: original V9.8-DIAG ZIP (SHA256 80be02bbe7de50ff30f478b1a77b1861ec01a8eb67752d61a85d7736a2bb1e07).
- Local Node v24.24.0: syntax check, 125 aligned coarse axis positions, 4 byte-identical mesh pairs, 2 nonaligned edge axes and finer LOD differences, original buffer integrity and all nine diagnosis switches plus missing/corrupt fallback: PASS.
- GitHub workflow commit 912cc2305154334cba98ad4c6ad1ad0c221f0887; browser regression pending. No physical mobile performance claim. Release gate closed.
