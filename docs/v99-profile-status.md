# V9.9 exact-support profile | 2026-12-21
Branch work/zug3d-v9; separate test build, V9.8.1 rollback unchanged.
- Original geometry active on every start/reload; five exact-support candidates 1135,1179,1519,1830,3135 toggle individually or as a single profile. Reset returns all original buffers. Six FIDs 129,1727,1871,2741,3124,3313 are unavailable through UI and overlay API; hypothesis data is never fetched.
- Only index.html and v9-building-overlay.mjs changed; 116 other baseline files hash-identical. No measured data, terrain, camera or streaming modifications.
- Local Node: syntax checks; five individual activations; ten full/partial/reset cycles; all blocked IDs rejected; actual candidate/original buffers byte-exact, unaffected batch unchanged. Existing 125 coarse axis test passed. ZIP 119 entries root index.html, CRC and all runtime hashes passed. SHA256 7ec3bb89cbf8ef08122a73ae8c3344b80b3ea8dc1c14056cbea56f1296903bd4.
- Browser regression (desktop Chromium, Pixel 7 Chromium and iPhone 13 WebKit emulation, plus V9.8.1 camera/retry regression) run 50897238650 in_progress; only after all tests pass the CI uploads test ZIP artifact. Physical Android deferred, no production release or approval for default adoption.
- Next: review browser reports and deliver verified test ZIP for user iPhone check. Keep original default.

## Browser failure and correction
- Run 50897238650: all three repair-profile UI tests and local QA passed; Android-profile camera regression passed. iPhone WebKit camera regression failed on third pinch: observer position moved from [508,580,653] to [193,221,249], while the recorded terrain LOD remained 4 m. The test could accept a previous queued render and read its ready state. This points to a synchronization race; actual LOD readiness must still be verified.
- New V9.9 camera test samples render counter atomically after event dispatch, waits for a newer frame and explicitly requires the exact LOD ladder plus matching mesh/target and ready state. Assertions retained; timeout logs full camera/stream data. No runtime/geometry/package change. Syntax check passed. New run 50898460812; result not yet confirmed. ZIP remains gated.

## Retest and delivery
- Run 50898460812, job 157112468317: PASS, all steps. Desktop Chromium, Pixel 7 Chromium, iPhone 13 WebKit profile activation/reset/reload/no blocked fetch; both mobile camera LOD ladder, retry and cache tests passed with strict readiness assertions. No runtime changes needed in this correction.
- CI built 119-entry itch ZIP (artifact 17478853400); local delivery SHA256 equals CI ZIP SHA256 7ec3bb89cbf8ef08122a73ae8c3344b80b3ea8dc1c14056cbea56f1296903bd4. Root index and CRC rechecked. Private test file delivered; not published.
- Next: user physical iPhone check (profile activation, reset, reload, zoom). Physical Android remains deferred. Original default retained; production adoption still not authorized.

## Blocked crossing proof — 2026-12-21
- Exact rational audit on original WKB: 1727 has four transverse interior/interior crossing witnesses (two intersection segments ~2.7194 m and ~5.3886 m, two much shorter); 3313 has two (~3 mm each). Each witness has strictly positive barycentric coordinates on both nonparallel triangles and a strictly positive interior-disk radius. These are geometric crossing witnesses, not an estimate of required positional correction.
- Unchanged support contains intersecting open planar disks. Re-triangulation or winding correction alone cannot make that support an embedded manifold; any real repair requires a surface decision and explicit approval or corrected source data. Both stay blocked; no coordinate edits or new source.
- 34 self-tests including interior and boundary-only controls; tools/v99-crossing-proof.py, docs/v99-crossing-proof-report.json. Original pilot ZIP and V9.9 itch ZIP SHA256 verified unchanged. No runtime change, no new version.
- Next independent task: building/terrain interface audit on existing measured data, while V9.9 physical iPhone confirmation remains pending. No Android device work until later.
