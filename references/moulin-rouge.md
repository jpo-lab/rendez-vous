# Moulin Rouge and Place Pigalle: feature sheet

Researched 2026-12-22, before modelling. Labels: **Measured** (laser, city or IGN outline, aerial picture, or camera geometry), **Observed** (counted or read off a photo), **Inferred** (scaled from a photo or chosen by eye), **Unknown**. Photo codes are listed with title, date, author, licence and position in `data/raw/references/moulin-rouge/credits.txt` (`m`) and `data/raw/references/pigalle/credits.txt` (`p`, `g`).

Sources: IGN LiDAR HD, BD TOPO outlines, current IGN aerial picture (`aerial.jpg` in both folders), 16 photos of the Moulin Rouge (2008 to May 2026), 26 of Place Pigalle (2014 to January 2026). Metro entrance positions: OpenStreetMap stairs, checked on the aerial picture.

**Period: today** (project decision). In 1976 the signs were different and are not shown.

**Axes, Moulin Rouge.** q to the right of someone facing it, p towards the street, y above the pavement (62.4 m). Origin at map (1634, -906), at the centre of the mill.

**Camera check.** One camera was fitted to photo m13 from outline corners. It puts the mill's peak at 17.2 m; the laser gives 17.0. Most points agree within 0.6 m; expect about 1 m of doubt on the bar building.

**Sails.** They fell in the night of 24 to 25 April 2024, new ones were lit on 5 July 2024 and have turned again since 10 July 2025 ([L'Écho touristique](https://www.lechotouristique.com/article/paris-les-celebres-ailes-du-moulin-rouge-sont-de-retour-un-an-apres-leur-chute), [Euronews](https://fr.euronews.com/2025/07/11/le-moulin-rouge-fait-la-fete-les-ailes-emblematiques-du-cabaret-parisien-tournent-a-nouvea)).

## 1. The mill
| Feature | Value | Evidence |
| --- | --- | --- |
| Body | round, radius 3.5 at the roof, 3.2 at a ring at y 12.9, wall top 15.1 | Measured |
| Windows | twelve, one facing the street straight on, each with a diamond above; pointed, latticed, lit yellow at night | Observed m09, m13; the rear ones Inferred |
| Small upper windows | two visible, at -30 and +60 degrees | Observed m13 |
| Cap | dark, wide eave (radius 4.1), red gable to the street, peak 17.0 | Measured, Observed m11, m13 |
| Sails | four, about 6 m long, red lattice with light strips, red outline, hub disc with a spiral | Observed m09; length published; hub height 16.1 Inferred |
| Direction and speed of the turn | | **Unknown.** Game: clockwise, one turn in 15 s |

## 2. The low building
| Feature | Value | Evidence |
| --- | --- | --- |
| Extent | q -11.2 to 10.6, front p 6.7, roof 7.1 | Measured |
| Canopy | plain sloping panel with MACHINE mirrored (left), ribbed curve pierced with holes (right), join at q -1.45 | Observed m06, m13 |
| Boards | two lit posters, y 2.35 to 5.1 | Observed m13. The show poster is replaced by plain coloured dancers: the photograph is not ours to copy |
| Awning | red, "MOULIN ROUGE" and small mills repeated | Observed m13 |
| Roof letters | MOULIN ROUGE, white tubes with a blue edge, 0.95 m high, q -5.9 to 5.7 | Observed m05, m10 |
| Terrace | timber deck and planting behind a white pipe rail | Observed aerial, m13 |
| Doors under the awning | | **Unknown** (crowd in every photo): plain dark glass |

## 3. The bar building and entrance
| Feature | Value | Evidence |
| --- | --- | --- |
| Building | q 11.6 to 19.5, front p 5.5, roof 17.5; four windows on three floors, a glazed top floor behind a balcony; tall chimney walls at both ends | Observed m13, Measured |
| Entrance drum | half round, out to p 8.8; red bands, MOULIN ROUGE in red tubes, y 5.15 to 7 | Measured (plan), Observed m11, m13 |
| Lantern | BAL in red letters round a cage, scalloped foot, red and white striped top at 11.3; DU below | Observed m11, m13 |
| Doorway | red tubes down both sides, "Féerie" in green, dark panel with small text | Observed m12, m13, m15 |
| Ticket office | next house on the right: two windows on two floors, red BILLETTERIE awning | Observed m13 |
| Plant tubs | red, along the kerb | Observed m13; exact places Inferred |

**Lights at 5 in the morning: Unknown.** The game shows them on.

**Hidden from the road, kept plain:** the halls behind (12 m high to p -36, about 18 m further back, laser).

## 4. Place Pigalle
| Feature | Value | Evidence |
| --- | --- | --- |
| Guimard entrance | mouth at map (2048.9, -697.3), stairs going east; outside 4.3 by 6 m | Measured (aerial) |
| Its parts | two green stalk lamps with red globes, METROPOLITAIN sign between, cartouche railings on a stone kerb rounded at the back, map board headed PIGALLE, three round lights over the passage | Observed g01, g05, g07 |
| Its heights | lamps 4.6, sign centre 3.65, railing 1.2 | Inferred g07, from an opening of 3 to 3.3 m ([Cercle Guimard](https://www.lecercleguimard.fr/?p=7137): 3 m is typical) |
| Nord-Sud entrance | mouth (1995.2, -717.2), stairs east; brown glazed stoneware posts and base, scrolled ironwork, map board, red METROPOLITAIN sign | Measured (plan), Observed p04 to p08; heights Inferred |
| Third entrance | mouth (2025.5, -709.6), stairs west; green ironwork on a stoneware base, four round lights | Measured (plan), Observed p01 |
| Depth of the stairs | | **Unknown.** Game: 3 m, dark passage beyond |
| Fountain | centre (1998.6, -683.0), dark stone rim with knobs, white basin 5.5 m in radius, eight-sided foot, one fluted bowl about 1.55 m in radius, one tall jet and a ring of small ones | Measured (aerial), Observed p15; heights Inferred |
| Garden round the fountain | replanted and paved in setts by 2025 | Observed p09 to p11. Planting not built: no plan of the new layout |

**Folies Pigalle and the other fronts of the square are ordinary façades: on hold.**

## 5. Checks and driver's review
- **Model against laser:** no broken surfaces. The low building, bar and mill stand where the laser shows them. The halls behind are one plain 12 m block, so taller parts at the back (18 m and more) are missing; the road does not see them.
- **Left neighbour:** raised to 20.8 m. Laser 21, map 16.
- **Drawing calls** at Pigalle read either about 800 or about 1,450, before and after this work alike: the count depends on whether that frame redraws shadows. No real increase.
- **Driver's card:** recognition Pass · street-level identity Pass · depth and materials Pass · light and contact Pass · motion and play Pass by automated drives, Unverified by the author. **Measured verdict: incomplete** (halls, new planting on Place Pigalle, depth of the stairs).
