# V9.10.1 mobile motion | 2026-12-21
Branch work/zug3d-v9. User reports physical iPhone movement lag in otherwise working V9.10.
- Mobile only: cap render DPR at 0.9 during held gesture or 180ms motion settle; original resolution restored afterward. No CSS layout or measurement changes. Desktop retains original render DPR. Terrain construction postponed while moving; previous valid mesh retained, latest target rebuilt on settle. Obsolete in-flight geometry not committed during mobile motion. Touch lifecycle handles last pointer up/cancel/lost capture and resets on visibility/context loss. User sees transient lower render resolution; physical smoothness not yet verified.
- Changed index.html and map-touch.mjs only; 117 files unchanged including all measured geometry, 2,500 native center records, profile and cache. Syntax, 16 terrain builds, 37,405 centers, 1,496,895 unchanged cells, 4 fallback cases, profile buffers and 10 switch cycles locally PASS. No browser performance claim yet.
- ZIP 120 root-relative entries, CRC and runtime hashes verified, SHA256 513008721e4a277eb804f51eac1a4c4b25df2d46904368c67087d9f436e575c6. Rollback original V9.10. Not delivered until browser gate.
- CI 50909592922 (in_progress): three profile/overview/fallback tests, two held-gesture tests measuring actual canvas pixel count/no rebuilds while held and full restore/cancel, two mobile camera/retry/LOD tests. Physical FPS not measured.
- Next: review CI and deliver if green, user physical iPhone retest. Android deferred.

## CI confirmation and delivery
- Run 50909592922, job 157150529188: PASS all steps. All three overview/profile/fallback tests, two held-gesture tests, two camera LOD/retry/cache regressions passed. Actual canvas pixel reduction while moving: Pixel 7 emulation 48.24% (539,720→279,350), iPhone 13 emulation 64.04% (582,660→209,547); zero terrain builds while held, exactly one on release, full idle resolution restored. Recorded test sequence ended with four builds and zero stale builds on both profiles (previous V9.10 16/17 builds and four stale builds); no physical FPS claim.
- CI ZIP artifact 17485571319; browser report 17485880155. Delivered ZIP identical to CI SHA256 513008721e4a277eb804f51eac1a4c4b25df2d46904368c67087d9f436e575c6. Root index, CRC, 120 files verified. Not published.
- Next: physical iPhone movement test to verify whether lag is resolved; Android deferred. V9.10 rollback unchanged.

## Physical iPhone feedback — 2026-12-21
V9.10.1 user screenshot and report: map looks blurry, including HUD displaying idle. Smoothness was not explicitly confirmed. Physical visual quality not accepted. Corrective V9.10.2 restores sharper iOS rendering throughout movement, with terrain deferral retained. No geometry change.
