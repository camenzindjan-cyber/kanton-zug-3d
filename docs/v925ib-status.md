# V9.25-I-B – Combined runtime & contact refinement

2026-12-22 · work/zug3d-v9 · Rückfall: 5fe593988e67fc07e2f3ccd026c57be09ecbe91b.

Implemented: bounded original building chunks plus native/coarse terrain streaming, transactional per-layer staging, camera coverage and collision guard. Near terrain replacement deferred if the camera/target height differs. Not a full distant building representation or release. Existing camera/touch/collision hashes retained. Contact: 18 priority candidates, actual rendered triangle intersections and conservative area coverage; no source edits or certification.

Local Node: 13/13 tests (contact clipping, building streaming, fetch binding); app/test syntax and Python prepare compile passed. CI browser/contact pending. Physical iPhone and Android pending, Android deferred. No FPS claims, no itch publication. Release blocked.
