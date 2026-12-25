# Palais Garnier

## 1. Identity

Place de l'Opéra, Paris 9e. Charles Garnier, 1861 to 1875. Depicted without the restoration cover (see Gaps). Sheet written 22 December 2026.

Local axes used below and in `src/garnier.js`: origin at the middle of the recessed front, x towards Rue Halévy (east), z towards the square, y up from the forecourt. Origin at map point (1613.65, 515.5), x axis (0.9621, -0.2728).

## 2. Images

All in `data/raw/references/garnier/` (outside Git, never used as game textures). Links and licences in `sources.json` there.

| File | Date | Licence | Shows |
|---|---|---|---|
| c7, c3, c4 | 3 Mar 2018, 11 Mar 2017 | CC BY-SA 4.0 | Whole front, almost straight on |
| c1, c2 | 11 Mar 2017 | CC BY-SA 4.0 | Side pediment, attic, masks and inscription close up |
| c5, c6 | 1861 | Public domain | Garnier's drawing of the front |
| d1, d2 | 1861 to 1862 | Public domain | Garnier's drawing of the east side |
| d4, d5, d6, d7 | 2011 to 2018 | CC BY / BY-SA | Night and dusk, oblique from the west, Apollo above the dome |
| s0, s3, s4 | 25 Jun 2024, 25 Mar 2025 | Panoramax | Poésie lyrique pavilion printed on the cover, side doors |
| p26-* | 29 Oct 2026 | Etalab 2.0 | Present state: centre wrapped in a white cover |

Published dimensions: front 32.12 m high and 70 m wide (quoted on the [PSS forum](https://www.pss-archi.eu/forum/viewtopic.php?pid=949380)), loggia columns 10.20 m ([Geneawiki](https://fr.geneawiki.com/wiki/Op%C3%A9ra_Garnier)). The 70 m agrees with the 67.2 m mapped across the set-back wings, not with the front block alone.

## 3. How it was measured

- **Position of the front.** The map outline puts it about 6 m too far forward. The city survey (pedestal corners and thresholds), photo c7 (dome hidden behind the roofline, attic flush with the columns) and the laser heights agree on the recess at z -6.1 and the pavilions at z -4.7.
- **Widths.** City survey: outer corners at x ±28.7, pavilion thresholds centred on ±23.35. Photo c7 read at that scale gives the bays.
- **Front heights.** Photo c7, camera solved at about 58 m from the recess, scaled on the published 10.20 m columns.
- **Roofs.** IGN LiDAR height layer (`data/raw/mnh`), 0.5 m grid. Near the front it counts the steps as ground, so about 1.6 m is added. It also shows a 22 to 24 m high band 2 to 5 m outside the real front, most likely scaffolding [Inference].
- **Check.** The model rendered from the solved camera and laid over c7 (`node test/garnier.mjs <label> neutral`). Main lines fall within about 10 of 1280 pixels, roughly half a metre.
- One photo, one survey, one drawing and one height grid. The 5 to 15 cm tolerances of the benchmark are **not** demonstrated.

## 4. Structure of the front

Pavilion, five bays, pavilion. Seven arches below, seven loggia openings above. Sixteen large columns in eight pairs. Attic flush with the wall below.

## 5. Features

| Element | Size and position (m) | Count | Label |
|---|---|---|---|
| Pavilions | 10.7 wide, centred ±23.35, 1.4 forward of the centre | 2 | Measured (survey, photo) |
| Bay spacing, centre | 7.63 | 5 | Measured (photo) |
| Steps | front at z 6.3, rounded ends at x ±20.9, rise to 1.6 | about 10 | Outline Measured (survey), rise Inferred |
| Arches | 3.7 wide, crown at 7.65 | 7 | Measured (photo) |
| Large columns | base 10.4, top 20.8, about 1.0 thick, fluted, paired 1.48 apart | 16 | Height published, rest Measured (photo) |
| Small columns, grey marble, gold capitals | top at 16.75, 3.36 apart | 14 | Measured (photo) |
| Round openings with gilded busts | centre 19.1, radius 1.05 | 7 | Measured (photo) |
| Names: Rossini, Auber, Beethoven, Mozart, Spontini, Meyerbeer, Halévy | under the busts, left to right | 7 | Observed |
| Red marble inscription ACADEMIE NATIONALE DE MUSIQUE | 19.2 long | 1 | Observed, length Measured |
| CHOREGRAPHIE (west), POESIE LYRIQUE (east) | over the pavilions | 2 | Observed |
| Curved pediments with reclining figures and shield | 10.6 wide, 2.8 high | 2 | Measured (photo) |
| Attic: N medallions, E groups | bay centres, pier centres | 5 and 4 | Observed |
| Gilded masks and garland | cornice 29.3 centre, 30.0 pavilions | 23 centre, 8 per pavilion | Observed count, height Measured |
| Gilded groups by Gumery: Harmonie (west), Poésie (east) | over the pavilions, top about 41 | 2 | Measured (photo). LiDAR reads about 1.5 lower and 2 m closer to the middle |
| Ground-floor groups, La Danse left of the east arch | beside each pavilion arch | 4 | Observed. Order of the western pair Inferred |
| Statues with round medallions above | on the piers between arches | 4 | Observed |
| Flags: EU west, France east | x about ±3.6, poles to 37.8 | 2 | Observed |
| Curved lead roof on each wing end | about 5.2 wide | 2 | Observed (c7), depth Inferred |
| Auditorium drum and dome | centre z -67, dome about 50, lantern top 58 | 1 | Measured (LiDAR, map) |
| Stage tower | z -82.5 to -125, eaves 46.3, ridge 56.5 | 1 | Measured (IGN aerial-photo heights, photos). Corrected 23 December: the laser read 6 m more |
| Apollo group on the gable | z -82, stands on the ridge | 1 | Position Measured, height follows the corrected ridge |
| Side rotundas | centre x ±42.9, z -72, radius 8.5, dome top 37 | 2 | Measured (map, LiDAR) |
| Flank doorway with pediment | z -17.95 | 1 per side | Doorstep Measured (survey), door Observed west (s3), Inferred east |
| Other side bays | arch, pedimented window, small window | 11 per side | Inferred from the 1861 drawing |
| Stone balustrade round the flanks | on the city survey's line, about 1.1 high | 1 | Line Measured, look Observed (s3) |
| Marble lamp columns, three lanterns | on the balustrade piers, about 7 high | 31 | Positions Measured, one Observed (s3), rest Inferred |

## 6. What makes it recognisable

1. Gold winged groups on both ends of the roof
2. Pale paired columns against a dark loggia
3. Green dome with Apollo above it
4. Red marble inscription
5. Gold mask crest along the roofline
6. Curved pediments on the end pavilions
7. Seven arches with white sculpture groups, La Danse on the right
8. Gilded busts in round openings

## 7. Verdicts, 22 December 2026

- **Driver's view:** the author, 22 December 2026: "it all looks good", except the north side, which looks generic.
- **Measured replica:** incomplete. See Gaps.
- Compared: approach, straight on, oblique, alongside on Rue Halévy, close up. Four correction rounds. Largest: façade moved back 6 m, attic brought flush, bays widened from 7.15 to 7.63.

## 8. Gaps

- **Present state.** In October 2026 the centre was wrapped in a white restoration cover, with advertising seen in 2024 and 2025. Treated as temporary and left out.
- **Sculpture.** Poses and silhouettes follow the photos. Faces, hands and drapery are simplified.
- **Sides.** Built from the 1861 drawing. Photo s3 shows at least one rectangular pedimented doorway that the drawing lacks. Unknown elsewhere.
- **East and west differ in reality.** The Emperor's double ramp on the west is only a balustrade line here. Some lamp columns are said to be statues instead [Unverified].
- **Light at 5 a.m.** Low warm light on the front and in the arcade is Inferred. The evening floodlighting is documented, dawn is not.
- **Dates on the name plates** are left out: only partly legible.

## 9. The back, on Place Diaghilev (23 December 2026)

The author: "back of Opéra is still wrong". Built in `src/garnier-back.js`. Heights from the forecourt of the main entrance; the ground behind lies about 2.3 m lower.

**Images.** Panoramax 7a2e95ce, bb24bd97, a8f886a1, 8763211e, 51541458, laid square to the walls. Looked at only.

**Stage height.** Two IGN surveys disagree. The laser gives eaves 52 to 54 and a ridge of 62 to 66. The aerial-photo heights give 46 and 56, and the street photos agree with them. All other roofs match in both. Something about 6 m taller was on the tower the day of the laser flight, perhaps works [Inference]. The game now uses 46.3 and 56.5.

| Element | Size and position (m) | Label |
|---|---|---|
| Two wings and a court between them | wing fronts z -152.7, x 9.6 to 20.5, cut corners to 27.7; court wall z -142.7 | Measured (map) |
| Cornice | 23.4 to 24.6 | Measured (photo) |
| Windows | four rows; tall ones 11.8 to 16.6 | Measured (photo) |
| Stage gable | corner piers with obelisks, arched window of three lights, six medallions with lyres, crown on the point | Positions Measured (photo), carving simplified |
| Gate | z -164.3, arch 3.35 wide, pediment top 12.75 above the street | Measured (photo) |
| Curved walls and side gates | from the gate to the wings | Line Measured (map), height Measured (photo) |
| Two hanging posters | 3.4 wide on the wings | Observed 2024 and 2025, design invented |

**Gaps.** Masks, garlands and the crown are simplified. The posters show no real production. Sides of the cut corners are Inferred from the wing fronts.
