# Grand Palais: feature sheet

Researched 2026-12-22, before modelling. Labels: **Measured** (laser, city or IGN outline), **Observed** (counted or read off a photo), **Inferred** (scaled from a photo or chosen by eye), **Unknown**. Photo codes (`a01` to `e07`) are listed with title, date, author, licence and size in `data/raw/references/grand-palais/credits.txt` (not in Git). Photos are references only: none is used in the game.

Sources: IGN LiDAR HD heights, BD TOPO outline (455 points) and 2018 aerial pictures (`a16`, `a17`, `b16`); Wikimedia Commons photos, April 1976 to 2026; Panoramax 360° street pictures of 2025 (Avenue Winston-Churchill and Avenue Franklin-D.-Roosevelt, CC BY-SA 4.0). Published sizes: about 240 m of front, nave 200 m long, glass dome 45 m and flagpole 60 m above the ground ([Ville de Paris](https://www.paris.fr/pages/les-petits-secrets-du-grand-palais-17477), [Structurae](https://structurae.net/fr/ouvrages/grand-palais)).

**Axes.** Q runs north along the front, 0 on the centre line. p runs east towards Avenue Winston-Churchill, 0 near the front wall. World position: q = Q - 1.9, x = 233 + 0.0778q + 0.997p, z = 1097 - 0.997q + 0.0778p. Heights are metres above sea level (NGF); the street is at 33.0, the front terrace at 34.3.

**How it was measured.** Horizontal positions come from the outline. Heights come from laser sections where the laser hit the feature, otherwise from 360° street pictures whose camera was solved against the outline. Expect 0.2 m on laser values and 0.5 m on picture values.

**1976.** The panorama of April 1976 (`a11`) shows the same front, roofs and sculpture as today. The 2021 to 2024 works left temporary flat covers in the laser data at the north end: the real glass lean-to roofs are modelled there from the south side and the 2018 aerial picture.

## 1. Front, Avenue Winston-Churchill
| Feature | Value | Evidence |
| --- | --- | --- |
| Porch columns | six, at Q ±4.35, ±6.9, ±15.85, p 5; 1.85 m thick; base 37.3, capital top 53.9; pedestals from the terrace with garlands and an oval | Measured (positions), Inferred (heights), Observed a06 |
| Porch cornice and balustrade | 57.5 and 60.5; flat blocks above each column | Measured |
| Porch rear wall | p -4.5; three doors at Q 0, ±11.4, 3.2 m wide; arched windows above | Observed a01, a15; sizes Inferred |
| Two piers | Q ±16.6 to ±33.4, front stepping out to p 11.1 | Measured |
| Pier orders | round columns at ±19.05 and ±30.9; flat pilasters at ±23.3 and ±29; one tall window between them, a cartouche above, a small door with a group above it: a winged woman and a seated youth on the north pier, two twisting figures without wings on the south one (c15, a01) | Observed a01, a06 |
| Pier cornice and attic | 57.5; attic to 64 with an oval medallion under a curved top | Measured |
| Great groups | north 73.3, *La Paix* (lyre, wreath), Lombard; south 73.8, *L'Art* (spear, shield, crescent), Verlet | Measured (tops), Observed d01, d02 |
| Small figures | four standing, one near each outer corner of the two piers, base 61, top 64.4 | Observed a01, a06; heights Inferred |
| Wing columns | 14 on each side, Q ±(37.3 + 4k), p 3; 1.25 m thick; 37.7 to 48.8 | Measured (positions), Inferred (heights) |
| Wing cornice and parapet | 51.3 and 53.7; open balusters between solid blocks | Measured |
| Vases | pairs above columns 1-2, 5-6, 9-10, 13-14; top 57.2 | Observed a01; height Measured |
| Wing rear wall | p -4.5; arched window in each bay; coloured mosaic frieze and carved panels above | Observed a06, a15. Mosaic scenes: subjects not copied, colours only |
| Seated statues | white, on plinths, every fourth bay; one read as *L'Art grec*, Béguine | Observed d05; other names Unknown |
| Ramps | curved low walls either side of the steps | Observed a06, c15; curve Inferred |

## 2. Corner entrances and quadrigas
| Feature | Value | Evidence |
| --- | --- | --- |
| Corner blocks | Q ±93.3 to ±113.4 with a deep hollow facing the crossroads | Measured |
| Hollow | 13.9 m across, 5.3 m deep; two free columns at its ends, two attached beside the door | Measured (outline), Observed c05 |
| Door and plaque | arch 36.4 to 42.7, 3.4 m wide, about 16 steps; plaque 44.9 to 47.9 | Inferred; steps Observed c05 |
| North plaque | readable (`c06`): credits Bouvard, Girault, Deglane, Thomas, Louvet, "1897 A 1900" | Observed |
| South plaque | only partly readable; left without text in the game | Unknown |
| Side panels | oval cartouche and hanging garlands in a long frame | Observed c05 |
| Attic | curved, scroll at each side, top 56.5; vases beside it | Measured, Observed c05 |
| Quadrigas, green bronze, Récipon | north: a draped woman holds up a wreath behind four rearing horses, figures falling below; top 62.7 by laser, wreath higher (about 65, Inferred). South: a nude youth with open arms; top 62.4 | Observed b07, b08, b09, d08 |

## 3. Curved ends, sides and rear
| Feature | Value | Evidence |
| --- | --- | --- |
| Curve | from (±111.5, -16) through ±118 to (±112, -76), radius about 66.6 | Measured |
| Bays | arched window below, small rectangular window above, attached columns between | Observed c05, a13 |
| Centre of each end | p -39 to -52.5, face ±119.8; two pairs of columns, a wide arched door, cartouche held by two women, lion head | Observed a13 (north). South end taken as its mirror: Inferred |
| North-west and south-west blocks | Q ±106 to ±114, p -77 to -90, paired columns | Measured, Observed c09 |
| West sides of the nave | p -88 from ±51 to ±95 | Measured |
| Link behind | Q -52 to +50.8, p -91 to -150; roofs 58 to 64 | Measured |
| Link, north front | four bays each side of door A, arched windows with small windows above; relief over the door; double stairs with balustrades; two seated groups on the parapet | Observed a14, c10, c11 |
| Link, south part | one roof slope, 58 at Q -50.6 rising to 62 at Q -26, rows of skylights | Measured, Observed a16; skylight count Inferred |
| Fountain in the north garden | low basin, three marble groups on its rim (*Miroir d'eau, la Seine et ses affluents* in the city data) | Measured (outline), Observed c10; poses simplified |

## 4. Glass roofs
| Feature | Value | Evidence |
| --- | --- | --- |
| Nave | ridge p -46.4 (average of eight laser sections, which run from -47.6 in the south to -44.1 in the north), 72.0; springs at p -24 and -69, about 57 | Measured |
| Nave section (distance from ridge : height) | 2:72, 6:71.6, 10:69, 14:67, 18:63, 22:58 | Measured |
| Nave ends | straight to Q ±79, then half domes down to 57 at ±98 | Measured |
| Cross arm | Q 0 to ±20, crest 73.5; front arch at p -6; back arm crest 71, rounded end near p -112 | Measured |
| Front arch | pale green steel, glazed, outer band 20 m in radius | Observed a01, a06 |
| Dome | centre Q 0, p -46.6; ring at radius 17, height 74.7; 81 at radius 4 | Measured |
| Lantern | grey, flared foot, ball; tip 94.3, pole top 101.4 (the laser reached 100.5) | Inferred from b02, scaled on the ring; agrees with the published 60 m |
| Low glass roofs | round the nave, 53 to 56 rising to 57 | Measured |
| Ribs | slate-blue, one every 8 to 9 m; white walkway with rail along the ridge | Observed b02, c05; spacing Inferred |

## 5. Palais d'Antin, Avenue Franklin-D.-Roosevelt
Own axes, turned 5.9°: centre at Q -3.2, p -168; u runs north, v runs out towards the avenue. The street is at 31.7 to 32.3.

| Feature | Value | Evidence |
| --- | --- | --- |
| Middle block | u ±15.4, v 26.8 to 28.6; recess ±3.9 | Measured |
| Columns | two pairs each side of the arch, at u 4.65/6.0 and 10.05/11.6; foot 39, top 50.3 | Inferred b11, e06 and the 2025 picture |
| Cornice, attic, crown | 53, 58.7, 64.5 | Measured roof levels, Inferred joins |
| Inscription | CE MONUMENT A ÉTÉ CONSACRÉ / PAR LA RÉPUBLIQUE / A LA GLOIRE DE L'ART FRANÇAIS | Observed b11, e06 |
| Arch | 7.9 m wide, relief with a reclining figure over a gilded iron door | Observed b11 |
| Steps | 11 modelled, with a lion, a ball and a child carved on each side | Observed b10; step count Inferred |
| Bronze riders | one each side on tall pedestals with ovals | Observed b11, e06 |
| Wings | u ±15.4 to ±61.4, wall v 23.4; six pairs of columns each | Measured (outline), Observed b11, e06; spacing 6.57 m Inferred |
| Wing windows | arched, a coloured frieze above; double barred windows in the base | Observed b11, d12 |
| End pavilions | u ±62 to ±69 with a tall relief and a group on the parapet | Measured, Observed d10 |
| Rear dome | oval, 25 × 23 m, drum 59 to 63, dome 68.5, tip 72.2; two small slate domes at u ±63, roof 62.3, finial 65.2 | Measured |

## 6. Still unknown
Names and exact poses of most small statues, the mosaic scenes, the text of the south plaque, the south end's middle bay, and the inside. The glass shows dark, plain glazing: the nave hall is not modelled.

## 7. Comparison
Seven rounds of pictures on 22 December 2026, set beside a01, a06, a07, b08, b10, c05, c10, c15 and d15.

Corrected after comparing: stone too pale; tall park railings where the photos show low hooped ones or none; map railings and walls crossing the building; quadriga horses too small and too low; wings on both pier groups (only the north one has them); a tall generic fountain in the north garden; carved lions; parapet groups too small.

Corrected after the laser comparison: two standing figures on the north pier were missing because of a program error; the south roof of the link was a ridge instead of one slope; nave ridge 0.9 m off; octagonal domes 1 m too high.

**Model against laser**, by squares of 8 m: on the front, the nave with its dome and the west wing, 94 to 95 in 100 squares agree within 2 m, with a typical difference of 0.5 to 0.7 m. Over the whole roof it is 82 in 100. Larger differences: 3 to 6 m on the low roofs of the north end and beside the crossing, where the survey caught the temporary covers of the 2021 to 2024 works [Inference: the 2018 aerial picture shows glass there]; 3 to 6 m on the rear lean-to roofs and at the joins of the link, which cannot be seen from the street.

**Driver's view:** recognisable from Place Clemenceau, the Champs-Élysées and Avenue Winston-Churchill. **Measured replica:** incomplete. Figures have no faces, carving is reduced, mosaics show colours and generic figures only, column heights are scaled from pictures. The three-lantern street lamps in front are the game's ordinary lamps, and lawn paths and planting are not modelled.
