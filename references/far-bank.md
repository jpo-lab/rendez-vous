# The far bank and the Seine bridges: source sheet

Modelled 23 December 2026, as they stand today. Code: src/orsay.js, src/institut.js, src/seine-bridges.js, src/bridge-heights.js. Photos (Wikimedia Commons, comparison only, never in the game): data/raw/references/bank/, codes below, credits in credits.txt. Heights are above the pavement in front unless stated.

Outlines come from the IGN map and the IGN aerial picture, heights from the IGN laser survey (Measured), unless stated.

## 1. Musée d'Orsay (5.19 km, 178 m away)
The map had no building here at all: the plot was empty.

| Feature | Value | Evidence |
| --- | --- | --- |
| Footprint, 175 m by 75 m, roof heights | width ratio against the laser 0.99 at 10 m, 1.00 at 20 m, 1.02 at 26 m, 1.11 at 32 m (vault edge a little too wide) | Measured |
| River front: seven great glazed arches, a pavilion with a large clock at each end, hotel wing on the west | | Observed o1 to o8 |
| Roof: slate pavilions with lead finials, long glazed vault, seated figures between shields | | Observed o2, o4, o5. Figures simplified |
| West front: two domed bays and the glass canopy of the entrance | | Observed o3, o8, the aerial picture. Bay sizes Inferred |
| Clock hands | stand still at five past ten | time chosen for the picture, not a fact |
| City names and "Paris-Orléans" lettering, banners | not written | Observed, left out |
| Rue de Lille side | plain | hidden from the route |
| Animal statues on the forecourt | not built | exact places Unknown |

## 2. Caisse des Dépôts, river front (5.38 km, 164 m)
Blank boxes 16.5 m high before; the laser gives 21.4 m (Measured, width ratio 0.97 at 10 m). Ground-floor arches, three floors of windows, slate roof with dormers: Observed o1, o7. Number of bays: Inferred. Court and back plain.

## 3. Palais de la Légion d'honneur, Hôtel de Salm (5.04 km, 217 m)
| Feature | Value | Evidence |
| --- | --- | --- |
| Low river front with a round pavilion, six free columns, busts in round niches, pediments, statues, green dome, flag | | Observed s1, s2 |
| Front 38 to 40 m wide; the laser gives 34 to 40 m depending on height | | Measured |
| Garden balustrade 9.2 m in front | | Inferred from s1 |
| Sphinxes, hedges | | simplified |
| Court on Rue de Lille | plain | hidden from the route |

## 4. Institut de France (5.63 km, 443 m)
| Feature | Value | Evidence |
| --- | --- | --- |
| Curved wings, two square pavilions, portico with four columns between piers, pediment with a clock | | Observed i1, i2; outline Measured |
| Drum radius 8.4 m, cornice radius 9.35 m at 25 m, dome profile to 34.2 m | corrected to the laser in the last round (the first version was up to 2 m too wide) | Measured |
| Lantern, ball and cross above 34.2 m | ball at about 40.6 m | Inferred from i2: the laser misses it |
| Inscription on the portico | a row of gilt marks | wording not drawn |
| Other courts | generic | hidden from the route |

## 5. Bridges
| Bridge | Value | Evidence |
| --- | --- | --- |
| Pont Royal (5.39 km, 77 m) | road at 35.3 m above sea level at the ends, 37.6 in the middle. The game had a flat road at 34.6 | Measured |
| | five arches, pointed piers with stepped caps; pier places from the aerial picture | Observed r1 to r4; arch heights Inferred |
| Pont du Carrousel (5.62 km, 63 m) | road 34.4, 36.0, 34.7 m. The south end was 5 m too low | Measured |
| | three flat arches; four seated stone figures (Louis Petitot); four dark green lamp towers | Observed c1 to c6 |
| | which figure sits on which corner, which way each faces | Inferred |
| | towers about 12 m high as drawn; at night the real ones are said to extend | Inferred from c3 / Unverified |
| Passerelle Léopold-Sédar-Senghor | long steel arch with timber deck | Observed n1 to n3; lower arch and inner stairs simplified |
| Pont des Arts | seven steel arches on stone piers | Observed a1 to a3 |

The middle line of the Pont Royal in the map bows by 0.9 m; it is straightened so that the pavement meets the stone face.

## Conflicts
- Map against laser: heights of the Caisse des Dépôts and both road bridges, and the missing Orsay. The laser wins.
- The ground survey keeps lumps of ground under the arches; they are lowered to the river bed.

## Not built
The vertical stone quay walls of both banks: the banks are still sloping ground, a general fault of the Seine in the game. Boats, booksellers' boxes.

## Quay walls and the ends of the Pont Royal (24 December 2026)

The height survey (one point every 4 m) turned the upright quay walls into rough slopes, and the map drew three loose walls across the ends of the Pont Royal. `src/quay-walls.js` now draws both banks from the Pont de la Concorde to the Pont des Arts.

- **Lines of the walls:** IGN BD TOPO, layer `construction_lineaire`, nature "Mur de soutènement", read on 24 December 2026 (free WFS service already used by `tools/fetch.mjs`). Water's edge: City of Paris water surface, already in the map.
- **Outline of the Pont Royal:** IGN BD TOPO, layer `construction_surfacique`: 17 m wide, and splayed over the last 12 m to 38 m at both ends. Pont du Carrousel, north end: 61 m wide platform, same source.
- **Heights:** street from the survey 7 to 9 m behind each wall; low quay set to 28.5 m throughout (survey: 27.7 to 29.5 m); south end of the Pont Royal 35.25 to 35.33 m, because the survey has a false hollow of 1.4 m there.
- **Solid stone parapet, splayed corners, pavement:** seen on Panoramax a4b670f9 and cb451c9c (May 2025) and c3e001e9 (March 2025).
- **[Inference]** The first and last arch run on under the splays (20.4 m span, close to the neighbouring arches), and each splay rests on a half-cone vault. No photo from the water was checked for this.
- **Left out:** ramps and stairs down to the low quay, trees' iron grilles, moored boats. The low quay cannot be reached by car.
- **Checks:** `node test/quays.mjs` (a parapet everywhere, no step above 12 cm on either bridge, both can be driven).
