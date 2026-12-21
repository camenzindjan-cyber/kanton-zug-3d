# V9.7.1 visual review — 2026-12-21

Read-only diagnostics on work/zug3d-v9. Source ZIP and detailed diagnosis hashes pinned in the generator. 965 original triangles across six buildings; no source coordinates changed.

- Generated and visually inspected 6 contact sheets: 60 opaque orthographic images (8 compass angles, top and bottom per FID), 12 full-building x-ray views, 12 detail x-ray views.
- 12 renderer self-tests passed (depth-order and camera basis); 84 embedded PNGs decoded and verified. The HTML and JSON reproduced byte-for-byte on an independent second generator invocation. CPU software rasterizer; no new browser/device test.
- 39 source faces marked from exact audit, 25 individually visible in opaque views. The other 14 cannot be distinguished in those views (occlusion, coincident faces or subpixel detail). X-ray is deliberately not a real interior view, nor proof of each face independently.
- FID 129: very small error patch, detail view necessary.
- FID 1727: prominent red intersecting face at a building-part junction, visible from SE/S/SW.
- FID 1871: narrow vertical seam and inclined transition at attached volume.
- FID 2741: broad side-face area with problematic edge incidences/orientation; highest visible extent among the nonmanifold cases.
- FID 3124: very narrow mark, detail view needed; cannot infer missing geometry from it.
- FID 3313: red thin contact patch at lower part of building junction.
- No deletion, vertex relocation, or topology change approved. Semantic roof/facade attribution is not established by the source triangles alone. Preserve all six originals.
- Visual report: ZUG3D-V9.7.1-VISUELLE-PRUEFUNG.html (Library), SHA-256 7206891a3a632d2e0832c703602aef0b23a4b36a2b96b1556bf623302eb79cf1.
- Generator: tools/visualize-v9-blocked.py; machine report: docs/v9-visual-blocked.json.
- Next: exact intersection/edge-support analysis for safe surface-preserving fixes, including connected components and geometry invariants. If no proof possible, remain blocked.
