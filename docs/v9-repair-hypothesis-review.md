# V9.7.1 — bounded repair hypotheses (2026-12-21)

Read-only, branch work/zug3d-v9. No runtime/package or main changes. Source and diagnostic hashes pinned.

32,912 bounded subset enumerations across 16 prior duplicate-removal trials; 40 self-tests; JSON and isolated mesh export reproduced byte-for-byte twice. Search restricted to previously implicated source faces, no new faces/vertices, no coordinate changes. Four meshes pass closed-edge incidence, orientation consistency, vertex links, zero degeneracies and exact self-intersection checks. All six original meshes remain unchanged.

| FID | Unique original face area omitted (cm²) | Certified support-distance upper bound (mm, rounded up) | Decision |
|---|---:|---:|---|
| 129 | 53.35 | 5.00 | Review only |
| 1871 | 10.39 | 4.01 | Review only |
| 2741 | 27.27 | 5.10 | Review only; 4 source winding reversals |
| 3124 | 1.00 | 4.01 | Review only |
| 1727 | — | — | No strict hypothesis in bounded search |
| 3313 | — | — | No strict hypothesis in bounded search |

Upper bound follows from convex distance to a shared retained edge, with exact squared rational bounds in the JSON; not a measured error or a claim of geometric equivalence. Candidate support is a subset of original support. The four deleted unique nonzero triangles require explicit approval before any replacement. Signed volumes of closed candidates are negative under original winding convention; no global outward-normal or semantic-solid approval is implied. Both crossing cases are single edge-connected components; simple disjoint-shell removal is not demonstrated.

Files: tools/repair-v9-hypotheses.py, docs/v9-repair-hypothesis.json, docs/v9-repair-hypothesis-meshes.json (review-only, never runtime). Next: visual before/after comparison of the four hypotheses and exact intersection-locus review of 1727 and 3313. No release or adoption.
