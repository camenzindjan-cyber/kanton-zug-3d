# V9.25-I-B – Combined runtime & contact refinement

2026-12-22 · work/zug3d-v9 · Rückfall: 5fe593988e67fc07e2f3ccd026c57be09ecbe91b.

Implemented: bounded original building chunks plus native/coarse terrain streaming, transactional per-layer staging, camera coverage and collision guard. Near terrain replacement deferred if the camera/target height differs. Not a full distant building representation or release. Existing camera/touch/collision hashes retained.

Local Node: 13/13 tests (contact clipping, building streaming, fetch binding); app/test syntax and Python prepare compile passed. GitHub Actions run 51125239072, contact job 157881147898 SUCCESS: all 18 priority candidates complete, 569 triangles, 8067 overlap intersections, no area mismatch or missing native tiles; 17 with minimum gap >0.25m, one sign-changing vertical gap (tile 1131-32 FID 635). Minimum gap of the 17: 0.27019–12.77634m. Report: v925ib-contact-report.json. Screening only, no automatic repair, original data unchanged.

Browser job pending at time of writing. Physical iPhone and Android pending, Android deferred. No FPS claims, no itch publication. Release blocked.
