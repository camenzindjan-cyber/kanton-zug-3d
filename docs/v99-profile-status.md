# V9.9 exact-support profile | 2026-12-21
Branch work/zug3d-v9; separate test build, V9.8.1 rollback unchanged.
- Original geometry active on every start/reload; five exact-support candidates 1135,1179,1519,1830,3135 toggle individually or as a single profile. Reset returns all original buffers. Six FIDs 129,1727,1871,2741,3124,3313 are unavailable through UI and overlay API; hypothesis data is never fetched.
- Only index.html and v9-building-overlay.mjs changed; 116 other baseline files hash-identical. No measured data, terrain, camera or streaming modifications.
- Local Node: syntax checks; five individual activations; ten full/partial/reset cycles; all blocked IDs rejected; actual candidate/original buffers byte-exact, unaffected batch unchanged. Existing 125 coarse axis test passed. ZIP 119 entries root index.html, CRC and all runtime hashes passed. SHA256 7ec3bb89cbf8ef08122a73ae8c3344b80b3ea8dc1c14056cbea56f1296903bd4.
- Browser regression (desktop Chromium, Pixel 7 Chromium and iPhone 13 WebKit emulation, plus V9.8.1 camera/retry regression) run 50897238650 in_progress; only after all tests pass the CI uploads test ZIP artifact. Physical Android deferred, no production release or approval for default adoption.
- Next: review browser reports and deliver verified test ZIP for user iPhone check. Keep original default.
