# 13 Quai Voltaire | Quay entrance only

## 1 · Identity

Paris 7e. [IGN address](https://data.geopf.fr/geocodage/reverse?lon=2.331637&lat=48.858665&index=address&limit=8) at 48.858658, 2.331630. Present day, following August 2025 photos. Architect and date unverified. From the river, no. 11 is on the left and no. 15 on the right. No exposed street corner. The IGN footprint 26885 has a long interior return and a separate frontage on another street. Only its final wall, 41, is covered here. The old renderer in src/world.js depicts an invented shoe shop under a full-height stack of flats. No bespoke shop here. Existing neighbours stay intact.

## 2 · Image log

Local keys refer to the original files in data/raw/references/left-bank. Panoramax supplied dated metadata in voltaire.json. Each link opens the source. No photo pixels enter the game.

- [P0](https://panoramax.fr/#focus=pic&pic=7f1c1035-064e-4438-9475-8acfffbd56e1) · 2025-07-29 · benoît c mdp · etalab-2.0 · Bus shelter obscures most of lower floor. Excluded from fit.
- [P1](https://panoramax.fr/#focus=pic&pic=6225289f-294b-45d8-b87b-b8c5dcfd9d8a) · 2024-09-18 · Cyril5C · CC-BY-SA-4.0 · East oblique across the gate. Van covers part of pavement.
- [P3](https://panoramax.fr/#focus=pic&pic=1c695519-d59c-4f84-bc74-0f5678bd71ba) · 2025-07-01 · benoitdd · CC-BY-SA-4.0 · West oblique. Lower arch and first balcony, scaffold on adjacent building.
- [P7](https://panoramax.fr/#focus=pic&pic=77d52553-815a-4524-bd93-7922b983d0b3) · 2025-07-01 · benoitdd · CC-BY-SA-4.0 · First floor, upper guard and rear window. Shelter blocks base.
- [P11](https://panoramax.fr/#focus=pic&pic=eefe5edd-1ce0-450c-821e-c2978b114430) · 2025-08-03 · Robot8A · CC-BY-SA-4.0 · August view along the quay. Detailed left bracket, scroll rail, dark joinery and leaf relief.
- [P15](https://panoramax.fr/#focus=pic&pic=255d9944-888c-4ab4-a4f2-e41ed0d7be7e) · 2024-09-18 · Cyril5C · CC-BY-SA-4.0 · Both wall joins and gate visible. Prior to scaffold.
- [P20](https://panoramax.fr/#focus=pic&pic=92c9865a-4b81-4b44-ac12-a08af7637c04) · 2024-09-18 · Cyril5C · CC-BY-SA-4.0 · From the west, lower portion blocked by vans.
- [P21](https://panoramax.fr/#focus=pic&pic=f3157bbb-232b-4807-ac82-1fe5153f1501) · 2025-08-03 · Robot8A · CC-BY-SA-4.0 · Opposite pavement with both adjoining façades and bike stands.
- [P26](https://panoramax.fr/#focus=pic&pic=33737d17-af95-4fb8-86ce-ff8d15f60973) · 2025-07-29 · benoît c mdp · etalab-2.0 · Unobstructed upper and dark door, scooter at foot. Best July elevation.
- [P28](https://panoramax.fr/#focus=pic&pic=cab7549d-18fe-4323-89b6-d8611fbb35e5) · 2025-07-01 · benoitdd · CC-BY-SA-4.0 · Near normal to gate, arch and both rails visible. Adjacent scaffold.
- [P34](https://panoramax.fr/#focus=pic&pic=e9dd4e60-ec5b-4c57-b72c-217f742c72ad) · 2024-09-18 · Cyril5C · CC-BY-SA-4.0 · Shelter obscures most of entrance. Rejected for measurement.
- [P41](https://panoramax.fr/#focus=pic&pic=c3c6f4bb-3cd8-4a0c-bc49-83021ad9a162) · 2025-07-01 · benoitdd · CC-BY-SA-4.0 · East oblique with scaffold and van.
- [P44](https://panoramax.fr/#focus=pic&pic=b25b9d4a-1847-43f7-9d90-99f2e4c77ddb) · 2022-11-13 · zach@rando360.com · etalab-2.0 · Tree and hoarding block view. Excluded.
- [P45](https://panoramax.fr/#focus=pic&pic=23a0d9db-d67a-46e1-adbf-137b25605762) · 2025-07-29 · benoît c mdp · etalab-2.0 · Oblique, cornice and door visible. Lower pavement obscured.
- [J · Jebulon, 17 December 2011, CC0](https://commons.wikimedia.org/wiki/File:Fa%C3%A7ade_%C3%A9troite_13_quai_Voltaire_Paris.jpg). Full-height portrait with clear foot, gate, two lanterns, both railings and roof setback. Earlier blue paint and white frame superseded by P11, P21, P26.
- M · IGN BD TOPO endpoints from the 20 December bake. H · local IGN LiDAR MNH at 0.5 m sampling via tools/mnh.mjs, ground-normalised. Source dates of individual returns unknown.

## 3 · Elevations and measurement

[July 2025 grid](../data/raw/references/left-bank/e26.png) · [September 2024 grid](../data/raw/references/left-bank/e15.png) · [Oblique](../data/raw/references/left-bank/e3.png). Reproduce with node tools/voltaire.mjs. One metre per 40 pixels in the surveyed plane. The left edge starts six metres to the left of the wall. Nominal camera height 1.8 m only for finding the wall. Zero for heights comes from the visible foot in each photo. No orthogonal exposed street sides.

The ends [1588.72,1928.51] and [1585.50,1926.84] give 3.6273 m. A [published description](https://www.parisladouce.com/2020/12/immeuble-le-plus-petit-paris-13-quai.html) gives roughly 2.50 m. That is closer to the opening than the mapped frontage. Retain both surveyed joins. No claim of a tape measurement.

A first attempt at triangulation of the window centre in P7 and P28, 9.66 m apart, puts the centre 1.16 m behind the plane. Including P3 moves it to 0.86 m ahead with 0.61 m maximum miss. The GPS accuracy field is 4 m. Heading, roll and vehicle position cannot support absolute depth here. Use the survey line for the façade, the independently sampled roof setbacks and relative dimensions from each image. The top does not follow the full 22.4 m footprint height. H gives 12.0–12.1 m at 0.5–1.5 m back, 16.0–16.1 m at 2.5 m and 16.8–16.9 m near 5.5 m back. The left and right foot are separately tied to the in-game pavement. Actual foot slope is unresolved.

| Source | Pavement, terrace, lower slab, gate crown in pixels down | Lower slab m | Gate crown m | Tall window width m |
|---|---|---:|---:|---:|
| P15 | 909, 517, 690, 733 | 6.73 | 5.41 | 1.41 |
| P26 | 851, 395, 600, 649 | 6.63 | 5.34 | 1.38 |
| J working crop | 1096, 297, 650, 737 | 6.73 | 5.41 | 1.46 |

The comparison uses height = 12.05 × (foot − feature) / (foot − terrace). Width = 3.6273 × image fraction between returns. J readings refer to a 640 × 2900 crop starting at (695,0) resized to 1190 high. Checks against P15 and P26 are subject to occlusion, roll and perspective. The spread of these ratios alone understates absolute error. Allow at least 0.2–0.4 m uncertainty on heights and 0.1–0.25 m on openings. Detail depths have no reliable centimetre solution.

## 4 · Structure

One bay across. Left jamb 0.68 + door 2.29 + right jamb 0.6573 = 3.6273 m on the map. These are ratios anchored to M, not independent proof of the real width. From pavement, one arched double door, one balcony and tall window above it, then one recessed upper window above a terrace. Slab levels 6.70 and 12.05 m. Roof starts near 16.05 m behind the setback. No street dormers visible.

## 5 · Feature record

Measurements are local metres. Depth is positive outwards. A question mark marks an unresolved dimension. Numerical projections on Inferred rows are relative profiles from the cited views, outside certified tolerance.

| ID | Element | From left | Above pavement | W × H | Depth | Shape and pattern | Material and colour | Source | Label |
|---|---|---:|---:|---|---|---|---|---|---|
| M1 | Street opening between neighbours | 0 | 0 | 3.627 × 12.05 | 0 | Party walls both sides | stone | M H P26 | Measured |
| M2 | Terrace and setback | 0 | 12.05 | full × 4 | −2 to −2.5 | recess between tall blind returns | pale stone | H P28 J | Measured |
| M3 | Roof | 0 | 16.05 | full × 0.8 rise | −2.5 to −5.5 | low slope, capped front edge | dark edge | H J | Measured |
| M4 | Roof rear, hidden skylights, chimneys, aerials | ? | ? | ? | ? | no clear view, none added | ? | H P26 | Unknown |
| W1 | Wall | 0 | 0 | full | 0 | smooth courses, no brick or quoins visible | pale warm limestone appearance | J P11 P26 | Observed |
| W2 | Wear, repairs and joints | ? | ? | ? | ? | small stains and joints unresolved | ? | P11 J | Unknown |
| D1 | Gate | 0.68 | 0 | 2.29 × 5.39 | ? | round head over two leaves | near-black in latest views | P15 P26 J P11 | Measured |
| D2 | Gate relief | centre | 4.5 | 1.6 × 1.1 | ? | oval above shaped panels, paired slots | dark paint | J P11 | Observed |
| D3 | Jambs | both | 0 | ? | ? | banded arch and stone foot, two wheel guards | stone, dark iron | J P11 | Observed |
| D4 | Paired lights | both | 3.15 | ? | ? | bracket sconces, rounded caps | dark metal | J P11 | Observed |
| D5 | Numerals | both | 2.8 | ? | ? | 13 twice, letterforms unresolved | small light plaques | J | Observed |
| D6 | Gratings, cellar, step, intercom, notices | ? | ? | ? | ? | no legible text or reliable profile | ? | J P11 | Unknown |
| B1 | Lower balcony | 0 | 6.70 | full | ? | projecting, with returns and two brackets | stone | P15 P26 J | Measured |
| B2 | Lower guard | 0 | 6.70 | full × about 0.95 | ? | paired inward curls, bowed ends | black iron | J P11 | Observed |
| F1 | Tall opening | 1.10 | 6.78 | 1.42 × about 3.94 | ? | shallow arch, one curved upper light over two lower panes, no shutters | dark frame, reflective glass | P11 P15 P26 J | Measured |
| F2 | Curtains or blinds | ? | ? | ? | ? | hidden by reflections | ? | P11 | Unknown |
| B3 | Upper rail | 0 | 12.05 | full × about 0.95 | ? | open iron guard, short returns | black | J P7 P26 | Observed |
| F3 | Recessed top opening | 1.1 | 12.05 | about 1.45 × 3.1 | −2.2 | rectangular transom over a pair of panes | dark frame | J P26 P28 H | Inferred |
| S1 | Two relief heads, foliage and supports | centre and sides | above door and window | ? | ? | winged head, upper face and carved vines, profiles unknown. Left plain | stone | P11 J | Observed |
| S2 | Drainpipe and gutter | right | full | ? | ? | thin vertical pipe, dark roof lip | metal | P26 J | Observed |
| G1 | Storefront, commercial signs, shutters, terrace seating, awnings | none | none | none | none | no shop in this bay | none | J P11 P26 | Observed |
| G2 | Bridge, passage, soffit, public through route | none | none | none | none | closed carriage entrance | painted timber appearance | J P26 | Observed |
| G3 | Street furniture | outside bay | pavement | ? | ? | shelter, cycle stands, trees across road. Retain surveyed positions | mixed | P11 P21 | Observed |
| L1 | Dawn | full | full | full | ? | gate closed, rooms dark, no confirmed lamp glow, ENE sun on wall | existing renderer | P11 P26, no 05:00 record | Inferred |

## 6 · Recognition priorities

Narrow silhouette between taller neighbours, dark round-headed carriage gate with raised oval, paired bracket lamps, one tall curved transom, a projecting iron balcony, a second rail in front of the recessed top level and a deep cut in the roofline.

## 7 · Gaps

The author chose evidence-only work on 20 December 2026. Leave the sculpted figures, lettering, unmeasured moulding profiles and unverified finishes plain. Need a square-on current photograph with a measured jamb and door opening, both close side views with a scale showing the balcony returns and gate recess, a view down onto the back of the roof and a dawn photograph for the lighting. No 3–5 cm claim. The survey does not certify a full building.

### Construction limits for the first review

| ID | Element | From left | Above pavement | W × H | Depth | Shape and pattern | Material and colour | Source | Label |
|---|---|---:|---:|---|---|---|---|---|---|
| P1 | Gate recess | 0.68 | 0 | see D1 | −0.20 | dark strip at jamb about 1/11 of opening | shadowed stone | P11 J | Inferred |
| P2 | Slab and rail | 0 | 6.7 | full × 0.18 | 0.6 | returned edge about 1/6 width, front with eight full scroll intervals | limestone, iron | J P11 | Inferred |
| P3 | Window reveal | 1.10 | 6.78 | see F1 | −0.13 | jamb about 1/11 of window | stone | P11 J | Inferred |
| P4 | Gate trim | centre | 4.5 | see D2 | 0.06 | narrow relief around oval and pair of panels | dark paint | J P11 | Inferred |
| P5 | Lantern arms | jambs | 3.15 | 0.24 × 0.5 | 0.4 | silhouette from J, depth unverified | dark metal | J P11 | Inferred |
| P6 | Hidden junction | both | above roof | full | −10 | return to parent roof where lower sampled strip ends | plain | H | Inferred |

### Review 1 | Structure

Compared shots/check/voltaire-round1/elevation.png and street.png with J, P11, P15 and P26. The new curved opening, terrace and top setback are visible. At 40 px/m the crown is at about row 484 and the terrace at 218 (zero at row 700), or 5.40 m and 12.05 m. These are checks against the chosen planes, not proof of real-world precision.

Largest differences in order, with actions for the next pass

1. No distinct two-leaf gate yet. Split it and raise the panels.
2. No oval surround. Add the dark moulded oval visible on both dates.
3. Missing lower iron guard. Count eight large bays on J and add the returns.
4. Missing upper guard. Add the visible paired curls and posts.
5. Main window reads as one large pane. Insert the two upright lights and curved transom.
6. Back window lacks its mullion and crosspiece. Add both.
7. Missing stone arch rings and jambs. Trace the smooth arch in J.
8. Missing lights. Build both wall brackets as unlit.
9. Stretched dark plaster grain across the stone. Use a matte pale cut-stone field.
10. Missing sculpted heads and leafwork. Retain blank stone where profiles cannot be established.

### Review 2 | Details

Compared shots/check/voltaire-round2/elevation.png and street.png to J and P11. At 40 px/m the lower slab is at row 432, the terrace at 218 and the tall window crown at 271. These give 6.70, 12.05 and 10.73 m relative to pavement. Largest remaining differences in order

1. Carved heads absent. Unresolved, leave plain.
2. Side foliage and relief over gate absent. Unresolved, leave plain.
3. Cornice lacks the two visible steps in J. Add both smooth courses.
4. The two projecting balcony supports are missing. Add the plain supporting mass visible in J, omit heads.
5. Two spandrels near the entry read flat. Add the outer arch band and shaping to the door leaves.
6. Thin downpipe on the right missing. Trace it from J, without unknown collars.
7. Missing two wheel guards at the gate foot. Add the curved dark profiles from J and P11.
8. Six upper iron panels have no narrow inner frames. Add the inner returns shown in J's close view.
9. The lower iron bars need the paired reverse curls on J. Add open ends and a central tie.
10. Plaque lettering and lamp castings remain simplified. Do not invent the type or ornament.

| ID | Element | From left | Above pavement | W × H | Depth | Shape and pattern | Material and colour | Source | Label |
|---|---|---:|---:|---|---|---|---|---|
| R1 | Upper guard | 0.28 | 12.05 | 3.07 × 0.95 | ? | six scroll panels with narrow rectangular centre | black metal | J crop 705,542 through 1255,772 | Observed |
| R2 | Downpipe | right | ground to 12.05 | about 0.08 × 12 | ? | single vertical pipe | dull metal | J P26 | Inferred |
| R3 | Balcony brackets | both sides | 5.5 | about 0.3 × 1 | ? | stepped mass visible under ledge | pale stone | J P11 | Inferred |
| R4 | Wheel guards | both leaves | 0 | about 0.28 × 0.38 | ? | curved dark bars | iron | J P11 | Inferred |
| R5 | Cornice and balcony lip | full | 6.52, 11.85 | full × 0.12 | ? | narrow stepped stone edges | pale stone | J P11 | Inferred |

## 9 · Three-building review

[Compare locally](voltaire-review.html). The two neighbours now have their own sheets. Their eaves control the two exposed side heights. Neutral, dawn and elevation captures are in shots/check/voltaire-block. The game reports 3.6273 m between the quay ends and pavement heights 33.843 and 33.812 m. Gate head 5.39 m vs 5.34–5.41 m from the registered images. Balcony 6.70 m vs 6.63–6.73 m. The 12.05 m terrace provides the vertical control, not an independent accuracy result. At 40 px/m the wall is 145 px wide. The gate head is about 216 px above pavement. Still need a measured datum, clear lateral views of the ledge and sculpture, and a dawn photo for lamp state. The bumper view partly loses the lower gate behind parked cars.
