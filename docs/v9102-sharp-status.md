# V9.10.2 sharp iOS | 2026-12-21
Branch work/zug3d-v9. Physical iPhone feedback: blur after adaptive motion update; screenshot HUD idle. Exact cause on physical device not independently measured.
- iOS device pixel ratio capped at 2 instead of 1.5 at rest, no reduction during moving/held touch. For DPR 2 devices (iPhone XR class), canvas backing matches device pixels; retained antialiasing and all existing deferred rebuild scheduling. Android adaptive profile unchanged, physical Android deferred. Existing information panel shows actual render DPR. Trade-off: iOS GPU pixel work increases versus V9.10.1; physical smoothness unknown.
- Only index.html changed; 118 files unchanged, including touch lifecycle, original building/terrain geometry and native-center data. Local JS syntax, 16 terrain builds, fallback, profile gates/reset passed. ZIP root index/CRC/120 files verified, SHA256 e451806cfd8a0fd7a1cab1c8246652d300fecfed4a2df8194aa1602b0bedce6d. Not delivered until CI.
- CI 50913389309 (in_progress): desktop and mobile profile/terrain, iPhone XR and iPhone 13 unchanged actual backing canvas during held motion, Android adaptive canvas, no rebuild while held / one after release, cancel, full camera and LOD regression. No hardware FPS claims.
- Next: deliver tested ZIP if green; user compare sharpness and lag. V9.10.1 rollback, no publication.

## CI confirmation and delivery
- Run 50913389309, job 157163558163 PASS all steps. iPhone XR emulation 1,483,776 actual canvas pixels idle and moving, iPhone 13 emulation 1,035,840 idle and moving; zero terrain builds while held and one after release. Pixel 7 emulation retained 48.24% motion pixel reduction. Three overview/profile/fallback checks, both mobile gesture/LOD/retry/cache regressions passed. No physical sharpness or FPS claim; actual GPU work higher on iOS for sharpness.
- CI ZIP artifact 17484654350; browser report 17485892413. Local ZIP identical SHA256 e451806cfd8a0fd7a1cab1c8246652d300fecfed4a2df8194aa1602b0bedce6d, 120 entries, root index and CRC verified. Private file delivered; not published.
- Next: physical iPhone sharpness/lag feedback. If movement still lags, prioritize geometry-preserving spatial culling/draw work instead of reducing iOS resolution. Android deferred.

## Physical iPhone feedback
- 2026-12-21: user confirms sharpness is good (V9.10.2 screenshot). Physical movement smoothness and FPS not confirmed. Preserve sharp iOS profile; next V9.11 spatial building culling. Android physical test remains deferred.
