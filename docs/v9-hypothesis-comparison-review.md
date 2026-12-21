# V9.7.1 hypothesis comparison — 2026-12-21

Read-only QA, work/zug3d-v9. No runtime changes, no adoption, no release.
- Four hypotheses verified against original WKB and candidate mesh SHA-256. 48 paired camera views, including 40 opaque pairs at 380×320 and eight detail pairs, 96 embedded PNGs decoded. Four contact sheets (16 sample pairs) visually reviewed, all 40 opaque pairs pixel-compared.
- Zero silhouette pixels changed in 40 opaque pairs. Two RGB pixels changed for FID 1871, zero for others; this is raster-resolution dependent, not geometric equality or device-browser testing.
- 12 rendering tests passed. Exact intersection-locus algorithm: six synthetic tests and nine original pair checks (symmetry, on both triangles, expected dimensionality). Both scripts reproduced reports byte-for-byte twice.
- FID 1727: four exact segment loci, longest 5.388562 m (other lengths 2.719412 m, 3.025607 mm, 0.074242 mm).
- FID 3313: four segments and one coplanar area; longest segment 0.208878 m; overlap 0.000313316 m². Pair-specific values, not a summed union. Exact rational LV95 loci are diagnostic only, never new mesh vertices.
- Four hypotheses continue to require explicit approval for unique nonzero surface omission. No strict candidate exists in the prior bounded search for the two intersection cases. Do not reinterpret measured surfaces based on size alone.
- Visual HTML on Library: ZUG3D-V9.7.1-REPARATURVERGLEICH.html, SHA256 c2cfb5ad8bdc8ad879764ba8bd786d62d9f0ae36dd6d47ecb94529bb9da1cc2b.
- Next: independent diagnostic-only opt-in preview of the four hypotheses, preserving original defaults and rollback. No automatic approval or change to the two blocked originals.
