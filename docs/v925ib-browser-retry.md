# V9.25-I-B.1 browser infrastructure retry

2026-12-22, work/zug3d-v9. Original job 157881148595, run 51125239072 cancelled after timeout during `playwright install --with-deps` apt downloads. No browser invocation or app error observed. Contact job successful independently. Replace the dependency installation path using official matching Playwright v1.56.1-noble image, separate pull vs browser run timeouts, exact same diagnostic preparation/test, no camera or original source edits. New CI pending; release blocked.
