# KettleCompanion review geometry

Assisted-by: Briar. This is a new, unrouted placement for review, not a
manufacturing release or a claim that the existing enclosure fits.

All 35 fitted schematic references are represented individually. The PCB
outline, test pads and unpopulated tuning footprints come from native KiCad.
The centred LED is at X12.70/Y17.15 mm. The substrate is nominally 1.6 mm.
See manifest.json for source hashes, part identities and proposed positions.

32 models use the KiCad community's nominal package CAD:
https://gitlab.com/kicad/libraries/kicad-packages3D
KiCad libraries are CC-BY-SA 4.0 with the electronic-design/generated-file
exception: https://www.kicad.org/libraries/license/
They are not exact manufacturer cosmetics or guaranteed maximum envelopes.

Three detailed meshes were obtained from the public EasyEDA component API
and linked supplier listings:

- J1: HRO TYPE-C-31-M-12, C165948;
  https://jlcpcb.com/partdetail/C165948
- D1: XINGLIGHT supplier listing C2843785;
  https://jlcpcb.com/partdetail/C2843785
- L2: supplier listing C913699;
  https://jlcpcb.com/partdetail/C913699

Only rigid registration transforms were used, not dimensional scaling.
LED polarity marking and inductor mesh width remain unqualified. The models
do not establish the LED's electrical identity or manufacturing suitability.
On 21 December 2026 Alex confirmed that Dimitris had verified redistribution
and explicitly authorised publishing these project assets. This records the
project's rights confirmation, not a general licence for other supplier CAD.

The enclosure body is the selected original ESPkettle14_wemos.stl. The base
was generated from its matching original OpenSCAD source, without redesign.
No explicit upstream enclosure licence was found in the source checkout.
The enclosure is included under the same rights confirmation and explicit
publication authorisation given by Alex on 21 December 2026.
The generated base is stored as standard binary STL: all 26,212 facets and
their order/winding are retained. Float32 coordinate quantisation is at most
0.000000953 mm relative to the original ASCII export; no geometry is trimmed
or scaled. The earlier ASCII export remains in the first review commit.

KiCad CLI 10.0.6 produced the native model; OpenSCAD 2021.01 produced the base
and diagnostic intersections. Viewer: Three.js 0.160.0 (MIT), loaded from
unpkg.com. Network access is required; this is not an offline viewer.

R2 retains the centred board pose and underside at the old header-support top,
Z=-0.4704 mm. The USB-end native corner radii changed from 1 to 3 mm; overall
25.4 × 34.3 mm dimensions, all component/pad centres and the enclosure are
unchanged. This removes the R1 corner intersections (about 1.409 mm³).
OpenSCAD finds no body intersection with a 0.3 mm substrate envelope. Boxes
containing all 35 nominal component meshes, expanded by 0.2 mm, clear body and
base. Direct component-mesh Boolean results were rejected because some source
meshes are not closed solids. The seated base/substrate result has effectively
zero volume; a 0.005 mm numerical lift removes contact. This is intended seating,
not a clearance gap or retention approval. Maximum manufacturer envelopes,
physical fit, print tolerances and plug/cable clearance remain unqualified.

Silkscreen now uses the product name on the front and back, PCB REV A on the
underside (first prototype PCB revision, not firmware/spec version), and BOOT/RESET
beside their switches. References and library outlines are retained on F.Fab,
not printed under components. The underside logo is a mono adaptation of the
original DD cube: original outer vertices/proportions retained, internal fold
joins cleaned, fine shadow omitted, 0.25 mm strokes. Its source hash is recorded
in manifest.json. It is not the unrelated device-node concept mark.

Native DRC: no USB hole-clearance errors, 103 unconnected items and 35 library
footprint differences. Four aliased outer ground lands now use 0.5 rather than
0.25 roundrect ratio, retaining their 0.6 × 1.14 mm envelopes and centres.
Locating holes and all four through-hole shell anchors are unchanged. RESET
silk moved 1.2 mm along the edge to clear the new radius. No silkscreen overlap,
copper/edge-clearance or text-height violations
are reported. No native shorts or copper-edge-clearance errors
in the final candidate. Courtyard boxes do not overlap; this is not independent
layout approval. Power, RF/antenna, LED and assembly questions remain open.

Build identity and asset hashes: review-checks.json. The separate historical
Michael R1 pack and canonical electrical board have not been replaced.

Service/JTAG pads are now thirteen custom 0.8 mm copper pads on a 1.27 mm grid,
with all ten original nets retained and three added USB port-side pads (VBUS,
D− and D+). Copper envelope: 5.88 × 3.34 mm instead of 11.16 × 3.54 mm.
This is not a standard connector pinout. There are no alignment
holes or a fitted header; a matching pogo fixture or soldered leads are needed.
The separate service-access schematic and native PCB both use the new custom
pad footprint. The frozen original source and Michael pack remain unchanged.
The native export checks all old pin nets unchanged and only the three added
pad nodes. Manufacturing reconciliation/qualification still remains open.
Service schematic ERC: zero errors, one pre-existing isolated RF-label warning.
