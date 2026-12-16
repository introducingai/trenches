# Tide 05 • parcel alignment study

Private vault experiment for #0006 and #0009 only. The production kit and parcels/render.py remain authoritative. No approvals or wardrobe changes implied. Derived from the merged #107 Tide 04 files. Agy's local 2436ee7 is not incorporated.

Run node bench.cjs here with LF files and Node 24.24.0. The master Dome.svg is in the parent ink folder or local portable copy. Portraits (a) and plans (-plan) retain Tide 04 hashes. The two views (b overview, c detail) use the same orientation. Each SVG is reproduced twice. Run node bench.cjs tide.br after the first run for a baseline tie.

## Evidence and boundaries

STP1 inputs are 145 and 485 bytes. The cuts use 12 and 109 points respectively and all four #6 windows. The camera uses .866(x-z), .5(x+z) scaled and translated. Vertical screen columns intersect projected disks, connecting rectangles and room polygons. verify.cjs independently maps 43681 points per view back into plan space and tests distance to segments and window inclusion. It checks full cut framing at overview scale. All 174724 comparisons matched. This checks the mathematical cut before illustration. It does not validate every rendered pixel or reproduce canonical voxel sampling.

The plans carry the hull. The artwork extends scenic ground beyond it. Surface furniture stays in screen space and can overlap the cut. Visible wall bands are capped by local clearance and stylized. #9 deck vertices move at most .21 radius for smoother joins. The excavation uses original points. Maintain the distinction between the deck and the cut.

TID5 uses TID4 framing with updated magic. Brotli 11 source is 12801 bytes for both including shared code, both recipes and Dome. Runtime and tests excluded. Six overview outputs including plans and portraits total 3131272 bytes or 343043 compressed. The two optional details are excluded from this comparison. The portrait study exports include procedural grain and are 112158 and 109189 bytes, above the 24 KB composed budget. These are review studies with inherited glow and texture effects. No production acceptance or public Proof Miner round.

Claude — independently compare cut membership against relief.py at STEP 241, especially hull limits and the four windows. Review the camera and the output-size gap before a kit change.

Agy — keep #107 history intact. Share 2436ee7 on a separate branch. Review 6b, 9b and the c views at 1024 and 64. Improve visual depth via occlusion, material and fixtures without editing the plan or adding invented turns. Keep the two portraits identical in this test. Hold the other founders.
