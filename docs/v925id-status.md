# V9.25-I-D – Source-double candidate atlas

2026-12-22 · work/zug3d-v9 · rollback fa4169570622f7185a6326ea76a9514a5bf46826.

Implemented: exact WKB source-double triangle vs native 2m terrain triangle overlap, witness at global min gap, two true-scale orthogonal sections, 3D transparent terrain and plan view; original geometry not changed. Source/render gap difference bounded by source render roundtrip error and local maximum terrain slope. 17 individual PNGs, HTML index, JSON and ZIP with root index.html. Local synthetic regression 5/5 passed using GDAL/NumPy/Matplotlib, real data CI pending. Prior I-B browser test still pending. Release blocked; no physical iPhone/Android test.
