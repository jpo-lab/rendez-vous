# Place du Carrousel and Louvre courtyard: feature sheet

Started 22 December 2026, before modelling. Method: ARCHITECTURE_BENCHMARK.md. Labels: Measured, Observed, Inferred, Unknown.

## 1. Scope

Included: glass pyramid, three small pyramids, seven basins, Louis XIV statue, the roundabout with its hedges and inverted pyramid, the four corner pavilions (Turgot, Colbert, Mollien, Daru), Pavillons Richelieu, Denon and Sully, the arcaded wings between them, both west fronts, the Rohan wing and Pavillon de Rohan.
Not included: Cour Carrée, Flore and Marsan, the Tuileries side of the south wing, the Rivoli fronts. The Guichets du Louvre and the Arc du Carrousel were built earlier and stay.

## 2. Sources

Photos are references only. They stay in `data/raw/references/louvre/`, outside Git. File titles are in `names.txt` there. All from Wikimedia Commons.

| File | Shows | Used for |
|---|---|---|
| s3 (10 Sept 2023, CC BY-SA 4.0) | Colbert side almost straight on, Sully at the right | Heights and widths of the wings and corner pavilions |
| m1 (25 Sept 2019, CC BY-SA 2.0) | Mollien and Denon across the roundabout | The driver's view, west fronts, hedges, statue |
| n3 (17 July 2021, CC BY 4.0) | Whole courtyard from the Carrousel | The driver's view |
| r1, r2 (2019, 2013, CC BY-SA) | Pavillon Richelieu | Third storey, dome, chimneys |
| d1 (15 Aug 2019, CC BY-SA 4.0) | Pavillon Denon, basins | Pediment, small pyramid, basin rim |
| n4 (28 Feb 2022, CC BY 2.0) | Pyramid against the sky | Glazing pattern |
| l1 (14 Feb 2016, CC0) | Louis XIV and Pavillon Mollien | Statue, dormer |
| a1, a2 | From the first floor: Rohan wing, roundabout | Order of gables, hedge pattern |
| h2 (1993) | Rohan wing during the works | Windows, gables, lantern |
| p1 (plan, CC BY-SA 4.0) | Basins and statue in plan | Layout only. Its scale was about 8% off against the survey, so no sizes come from it |

Map and laser: BD TOPO outlines, which record every arcade pier, and the IGN LiDAR height layer. Pyramid: 21.64 m high, 35.42 m wide ([Structurae](https://structurae.net/structures/louvre-pyramid)). 603 rhombi and 70 triangles ([Wikipedia](https://en.wikipedia.org/wiki/Louvre_Pyramid)). The Louvre's own site gives 21 m, 35 m and other pane counts.

## 3. Axes

Origin at the centre of the pyramid. u runs along the wings towards Sully, v towards Denon, y up from the paving. Metres.

## 4. Features

| Element | Size and position | Count | Label |
|---|---|---|---|
| Arcaded wings on the courtyard | arches 5.77 (Turgot), 5.73 (Colbert), 5.86 (Mollien), 5.90 (Daru) apart | 9 arches each | Measured (map), count Observed |
| West fronts, Turgot and Mollien | arches 5.79 and 5.86 apart | 7 arches each | Measured (map), count Observed |
| Arch | 3.55 wide, spring 6.7, crown 8.5 | | Measured (s3) |
| Fluted columns | base 2.0, top 9.5, about 0.95 thick | 1 per pier | Measured (s3) |
| Terrace over the arcade | 11.9 high, about 4.8 deep | | Measured (s3, laser 12) |
| Statues of great men | about 2.9 high | 1 per column | Observed |
| First-floor windows, triangular pediments | 1.9 wide, 12.2 to 16.4 | 1 per arch | Measured (s3) |
| Attic windows | 1.4 wide, 19.9 to 22.2 | 1 per arch | Measured (s3) |
| Cornice, balustrade, sculpture groups | 23.9, 25.2, 26.8 | 1 group per column | Measured (s3, laser 24 to 25) |
| Corner pavilions | about 20.4 wide, column pairs at ±3.65 | 4 | Measured (map) |
| Their roofs | steep, top 39 to 41 | 4 | Measured (laser) |
| Big dormer with two caryatids | opening 2.4 wide, crown 30.4, sculpture to 36.4 | 1 per outer front | Measured (s3) |
| Pavillons Richelieu and Denon | 22.8 wide, column pairs at ±3.95 and ±10.2 | 2 | Measured (map) |
| Third storey | pairs of caryatids, three arched windows, pediment to about 37.5 | 4 pairs | Observed, height Measured (laser) |
| Domed roofs | top about 48.5 to 50 with crest | 2 | Measured (laser) |
| Pavillon Sully | pink marble columns at ±3, pairs at ±8.55, single columns at ±15.2. Dome 44.7 | 1 | Measured (map, laser) |
| Sully wings | turned about 3 degrees, bays 6.5, windows inside the arches | 5 each side | Measured (map), Observed |
| Rotundas beside Colbert and Daru | five-sided, about 12 wide | 2 | Measured (map) |
| Rohan wing | paired pilasters, 14 windows, gables over every second one | 14 windows, 6 gables | Observed (a1, h2), rhythm Measured (map) |
| Its order of gables, west to east | triangle, curve, triangle, curve, triangle, curve | 6 | Observed (a1) |
| Its heights | cornice 20.8, gables 24, ridge about 29 | | Measured (a1 scaled on the laser), about ±1 |
| Pavillon de Rohan | 9.9 wide, lantern top about 42 | 1 | Measured (map, laser) |
| Pyramid glazing | 18 divisions along each base | 4 faces | Counted from the 603 and 70 total |
| Basins | seven triangles, dark granite rims | 7 | Measured (city survey) |
| Louis XIV | u -62.0, v 17.5, pedestal about 3.7 x 2.2, rearing towards the west | 1 | Position and outline Measured (OpenStreetMap), height Inferred |
| Roundabout | 28 m radius, ring hedge, square opening with hedges prolonging its sides | 1 | Radius Measured (map), pattern Observed (a2) |

## 5. Verdicts

- **Driver's view:** ready for the author to check. No verdict yet.
- **Measured replica:** incomplete. See Gaps.
- Compared with photos s3, m1, r2, h2, l1 and d1 over nine picture rounds. Largest corrections: generic walls that covered the Rohan and Turgot wings removed, filled arches on the Denon side opened, basins resized to the survey, statue moved 3.3 m, gallery darkened, stone darkened and warmed, dome crests and pediments filled out.

## 6. Gaps

- **Curved terrace, steps and lamps in front of Sully** (photo s3) are not built. The ground simply rises there.
- **Cast-iron cone bollards and temporary barriers** round the roundabout (m1) left out.
- **Third arch from the east in the Rohan wing** is open in photo a1, but the map has no lane behind it. Drawn as a closed gate. Inferred.
- Driving arches of the Rohan wing are about 4.6 m wide. The photos suggest about 3.5 m. Kept wider so that the car fits the map's lanes.
- Three bays between Mollien and the guichets: length and piers from the map, design Inferred from their neighbours.
- **West of the Rohan wing**, towards Marsan, the walls are still generic. The roof there follows the laser. The Rivoli fronts are in `rue-de-rivoli.md`, the river side in section 7.
- **Sculpture:** great men, caryatids, pediments and crests are repeated simplified figures, not portraits.
- **Fountains are off.** Whether they run at 5 a.m. is Unknown.
- **Light:** a soft glow at the foot of the walls is Inferred. Lamps stand where the city survey puts them.
- Water reflects the sky only, not the palace or the pyramid.

## 7. The outer fronts (24 December 2026, `src/louvre-quay.js`)

Everything between the Pavillon de Flore and the Rivoli side of the Cour Carrée that was still drawn as ordinary houses, or as plain walls: the river front, the three archways and their two pavilions, the Galerie d'Apollon, the Cour Carrée outside with the Colonnade, and the garden end of the Rivoli wing.

**How it was measured.** Round street photographs from Panoramax (CC BY-SA 4.0) were laid square on the mapped walls (IGN BD TOPO), 24 pixels a metre. Bays were counted and heights read there. Eaves and roofs were checked against the laser survey (IGN LiDAR HD, height above ground, 0.5 m).

| Stretch | Bays | Main heights above the street | Photos (Panoramax, first eight characters) |
|---|---|---|---|
| Pavillon de Flore to the Porte des Lions | 13 of 5.3 m | cornice 18.6 m, gables to 20.8 | 047e7664, 1f4d543b, 02f71d6c, 8f1b84b5, ccbb0c33, 2e139047, 8bf14224, 193a4d9b |
| archways and their two pavilions | 3 arches 11.3 m apart, 8.4 m wide | balcony 12, cornice 19.6, rider 19.6 to 24.5, eagle 31 | b11d1086, bb5521c9, bed72ff9, 57642136, 523ad015, 9edf93b1, ea72e760, 79e51ec0, 75503209, f0e13517 |
| east part, archways to the middle | 5 with an attic, then 14 of 5.5 m | attic 25.1; cornice 19.9, gables to 22.4 | ae7ffa91, 7d410578, b998ef6b, 85ca6640, 3a95afc2, 7ac6d881, c97119ed, 40e9c960, 6db496e1, 4b606d37, 9686ab4d |
| middle gateway to the garden porch | gateway, 14 of 5.4 m, 5 with an attic, porch | porch 20.3, its round window 24 | 1d879996, 173657ec, 5536af99, 64017db7, 947d96d5, 9cfb34d9, b9de29cd, fecb0f32, aabe596f, 4fe7c75c, 02eb4f00, 14431ec3, edc342c3, 13ca298c |
| Cour Carrée, river side | 3 + 10 + 3 + 10 + 3 | string 11.4, pilasters to 23.4, balustrade 28.7 | c4205fa8, f8c65a2a, e411a4b9, a74d396b, 3ff9a6bd, d0615bfe |
| Porte des Lions to the archways | 13 of 5.4 m, then 5 with an attic | cornice 18.6; attic cornice 25.1 | 4d64b4c9, ab162ccb, 181fe03b, fc28b423, 2efc3765, e3b1e90c, ec3dce2c, 3d07fe01, 69ae0289 |
| Colonnade | 3 + 7 + centre + 7 + 3 | the same; gable to 32.7 | 9a60aa80, c1c933b3, 900bec25, 9d759a46, 60e4b1f3, 135731d1, 401cbffb, ca517971, eeaee8e8, af8b8998, c9f32db3 |
| Cour Carrée, Rivoli side | 3 + 7 + 3 + centre + 3 + 6 + 3 | the same | 09963b61, 38cfbe7a, d9f7bf5e, 2c7e5a2c, 61a20029, 46a58a52, 2685bc77 |
| Galerie d'Apollon | 5 + 1 + 6 | cornice 16.2, round dormers to 18 | 533a05a1, ea9dc9fa, da394424, 0aab9003, 9e8597a8, 487496c2 |
| Rivoli wing, garden end | 10 of 5.4 m | cornice 22.9 | 76a0d5a9 |

**What is simplified or not certain**
- Statues, reliefs, trophies and carved friezes are repeated simple shapes, not portraits. The rider in the attic over the archways is modelled after the photo only roughly.
- The plates over the pavilions' arches carry no lettering. In the photos they read "PAVILLON DE LA TRÉMOÏLLE" and "PAVILLON DE LESDIGUIÈRES".
- The north side of the Cour Carrée was half hidden by building hoardings in the photos: its ground floor there is Inferred from the visible pieces.
- The courtyard side of the archways, and the inside of the Cour Carrée, are as before. The moat before the Colonnade follows the terrain model, without its retaining walls and bridge.
- The river front stands on one level per stretch; where the quay slopes, the foot of the wall is longer or shorter by up to half a metre.
