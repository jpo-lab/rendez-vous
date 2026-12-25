# Place de la Concorde, bridge and Assemblée nationale: feature sheet

Researched 2026-12-22, before modelling. Labels: **Measured** (laser, city survey, aerial, map), **Observed** (counted or read off a photo), **Inferred** (scaled from a photo or chosen by eye), **Unknown**. Photo codes (`ob1`, `cr2`…) are listed with their Wikimedia titles in `data/raw/references/concorde/sources.txt` (outside Git; the photos never ship in the game).

Sources: IGN LiDAR heights and BD ORTHO aerial, IGN BD TOPO, Ville de Paris street survey, OpenStreetMap; [Ministry of Culture on the obelisk](https://www.culture.gouv.fr/Regions/Drac-Ile-de-France/Actualites/Actualite-a-la-une/L-Obelisque-de-Louxor-fait-peau-neuve); [Structurae on the bridge](https://structurae.net/en/structures/pont-de-la-concorde); [Assemblée nationale on the 1806 front](https://www2.assemblee-nationale.fr/decouvrir-l-assemblee/patrimoine/palais-bourbon-et-hotel-de-lassay/l-histoire-du-palais-bourbon-et-de-l-hotel-de-lassay/les-travaux-realises-sous-le-premier-empire). [City panel on the Fontaine des Mers](https://cdn.paris.fr/paris/2023/03/15/panneau-de-la-fontaine-des-mers-concorde-2I0T.pdf) for its figures and colours.

World axes: x east, z south, metres. The square is turned about 25.5°: "front" below means along (0.9025, 0.4306), "out" means (-0.4306, 0.9025), towards the river.

## 1. Obelisk
| Feature | Value | Evidence |
| --- | --- | --- |
| Centre, ground | (816.45, 1170.3), 33.1 m | Measured (OSM, survey) |
| Total height | 33.37 m | Measured (OSM, Ministry) |
| Gilded cap | 3.60 m | Published (Ministry) |
| Shaft visible under the cap | about 20.9 m, 2.42 m wide at the foot, 1.55 m at the top | Inferred: published 22.8 m monolith less its hidden point; widths from ob8 |
| Pedestal | 8.87 m: base mouldings, slightly tapering die, heavy projecting cap, thin plinth | Height by subtraction; shape Observed ob1, ob8 |
| Shaft colour, pedestal colour | brown-pink granite; grey speckled granite | Observed |
| Scene at the top of each face | kneeling king offers to a seated god with two tall plumes | Observed ob2 |
| Below it | three columns: sun disc and falcon, bull, panel of stripes, then birds, reeds, water, baskets, cartouches; ankh and triangles at the foot; plain band below | Observed ob2, ob4, ob5, ob7. The order follows the photos where they show it; between them the signs are a simplification, not a readable text |
| Gilded texts and drawings | machines on the north and south faces, French text on the west, Latin on the east | Observed ob1 (south drawings), ob6 (Latin), ob8 (French, with the Tuileries behind, so the west face). Latin on the east by elimination |
| Railing | iron with gilded points on a stone kerb | Observed ob1; its distance (7 m from the centre) is Inferred, hidden by the 2024 works in the aerial |

## 2. The two fountains (Fleuves north, Mers south)
| Feature | Value | Evidence |
| --- | --- | --- |
| Centres | (844.1, 1113.0) and (788.7, 1227.8) | Measured |
| Basin | 15.5 m across, wall about 1.2 m | Measured (aerial); height Inferred fm2 |
| Stone posts | 12, in pairs: gaps of 40° and 20° in turn | Observed fm2, fm7 (angles fit within 2°) |
| Panels between posts | 10 round ones in the wide gaps, 5 in the narrow | Observed fm2, fm7 |
| Post tops | bronze shell hoods with scrolls and a pine cone | Observed fm7 |
| Total height | about 8.6 m | Inferred fm2 (scaled on the basin); the laser gives 9.8 to 10.2 m with the water running |
| Lower bowl, upper bowl | 5.6 m and 2.9 m across, rims at about 4.95 and 7.5 m | Measured (aerial) and Inferred fm2 |
| Centre | six green and gold ship prows, gilded dolphins between them, six seated figures round a fluted drum, ribbed bowl, standing figures and swans round a second drum, upper bowl, scaled top | Observed ff4, fm3, fm4 |
| Colours | brown for the skin, antique green for the clothes, gilding on attributes and ornaments | Published (city panel) |
| Tritons and nereids | three of each, about 5.2 m from the centre, behind the narrow gaps, each holding a gilded fish that throws a jet to the lower bowl | Measured (aerial) and Observed fm2, ff1 |

**Before:** a rim 0.55 m high and a small prism: the author was right that they were too small. The basin's width was right; the tall centre was missing.

## 3. The two palaces (west: Crillon group; east: Hôtel de la Marine)
Both fronts follow one design, mirrored. Mapped fronts: (799.7, 965.5) to (882.9, 1005.2) and (904.9, 1016.3) to (988.3, 1056.0).

| Along the front | m from the west corner | Evidence |
| --- | --- | --- |
| Plain block, portico, plain block | 0 to 3.3, 3.3 to 17.7 (stands 1.1 m forward), 17.7 to 21.0 | Measured (survey) |
| Colonnade | 21.0 to 69.5: 12 columns, 11 arches below, columns 4.26 m apart | Width Measured, count Observed ma3, cr4 |
| Block, portico, block | 69.5 to 72.8, 72.8 to 87.1, 87.1 to 90.4 | Measured |
| Side towards Rue Royale | stands 1.8 m proud for 22.8 m, 6 columns | Measured; count Observed cr1 |
| Outer side | 1.8 m proud for 14.4 m, 4 columns | Measured; cr5 shows three and part of the fourth |

| Height above the pavement | m | Evidence |
| --- | --- | --- |
| Ledge over the ground floor | 7.2 to 7.65 | cr2, scale 34 px per metre |
| Feet of the columns, top of the lower balustrade | 8.75 | cr2 |
| Capitals | 17.5 to 18.45 | cr2 |
| Cornice top | 20.7 | cr2; laser agrees |
| Roof balustrade | 21.4 to 22.4 | Measured (laser 22.4) |
| Point of the pediments | 24.2 | Measured (laser 24.1 to 24.2) |
| First and second floor windows | 8.8 to 12.5 and 15.3 to 17.75; 1.8 and 1.55 m wide | cr2 |
| Arches | 2.65 m wide, crown 6.1 | cr2 |

Other details, all Observed: niche, oval medallion and tablet on each plain block; hoods on consoles over the first-floor windows; carved swags under the second-floor sills; coursed ground floor with fanned stones over the arches; tall middle door with two big consoles; carved pediments; a trophy of arms on every plain block; balustrades between columns. Depth of the gallery behind the columns: 3.2 m, Inferred from ma5. Pediment figures are simplified. Crillon flies a tricolour on its west pavilion (cr2), the Marine one in the middle (ma3).

## 4. Pont de la Concorde
| Feature | Value | Evidence |
| --- | --- | --- |
| Spans | five: 25, 28, 31, 28, 25 m | Published (Structurae); pier positions Measured on the aerial agree |
| Pier blocks | at 43.3, 12, -21.9 and -53 m from (706.4, 1398.4), towards the square | Measured (aerial, both sides) |
| Water, roadway | 27.2 m and 34.7 m | Measured |
| Piers | round drums with a capital moulding, a bracketed block above, and a plain stone block rising over the parapet | Observed po1 |
| Parapet | balustrade panels between solid blocks, cornice on brackets below | Observed po1, po6 |
| Arches | very flat; springing 30.4, crown 33.1 | Inferred po1, po4 |
| Lamps | brown cast-iron lanterns | Observed po1 |

## 5. Assemblée nationale (Palais Bourbon, river front)
Centre of the column line (641.9, 1532.0), facing the bridge.

| Feature | Value | Evidence |
| --- | --- | --- |
| Columns | 12, 3.565 m apart, smooth shafts, leafy capitals | Measured (OSM); Observed bo1 |
| Platform and column tops | 4.6 and 18.4 m above the street | Measured (OSM) |
| Cornice, point of the pediment | 21.5 and 28.2 m | Laser plus platform; bo1 and po1 give the same slope |
| Stair | 30 steps across the front between two side walls | Published (count); extent Measured |
| Frieze | carved, with a plate reading ASSEMBLÉE NATIONALE in gilded letters over the middle | Observed bo1, po6 |
| Pediment | France standing in the middle on steps, eight standing figures each side falling to reclining ones | Observed po6; simplified |
| Wings | set back, same cornice line, corner pilaster, carved panel | Observed po1, po6, fm2 |
| Statues in front | Athena and Themis standing on tall pedestals, four seated ministers | Pedestals Measured (IGN); figures Observed bo1, po6; the inner two ministers' places are Inferred |
| Flags | five on tall poles at the left | Observed bo1, po6 |

## 6. Smaller pieces, because every photo shows them
Eight pavilions with seated cities (Measured places and 5.2 m height; Observed st1 to st3), rostral columns (13 whose places are mapped; about 8.8 m, Inferred la2; the square has more, **Unknown** places), two Marly horses (mapped pedestals, 3.5 m), and the old cast-iron lanterns. The city's lamp file says 9 m for most lamps; ob1 and ma3 show old lanterns of about 6 m, so those are drawn.

## Known gaps
- The low stone balustrades round the square, seen in ma3 and cr2 before the palaces, are not built. Their mapped places were not looked for.
- Stone is cleaner and more even than in the photos.
- Sides and backs of the palaces beyond the columned parts keep the ordinary street front.
- City crowns, medallion portraits and pediment figures are simplified shapes.
- No interior behind the arches: a plain gallery wall with windows.
