# Place Vendôme

## 1. Identity

Paris 1er. Uniform fronts after Jules Hardouin-Mansart, about 1700 to 1720 [Unverified]. Column put up to celebrate Austerlitz, pulled down on 16 May 1871, put up again from 1874 ([Wikipedia](https://en.wikipedia.org/wiki/Place_Vend%C3%B4me)). Sheet written 23 December 2026, after the author noted the square was missing. Not on Lelouch's route: reached in free drive.

Axes in `src/vendome.js`: metres east (x) and south (z) of map point (1425.99, 948.55). The column stands at (-0.2, -0.3). Paving at 33.3 m above sea level.

## 2. Images

Looked at only, no pixels in the game. Working copies in `data/raw/references/fronts/hd/` (outside Git).

| Source | Date | Licence | Used for |
|---|---|---|---|
| Panoramax bb11ab5d, 85689d4e, 34547ed6, a8790449, 2766df4e (360°) | 15 Sep 2023 | see Panoramax | Fronts, column, lamps, side streets |
| Panoramax dea2b892, be36fedb | 8 Nov 2024, 25 Jun 2024 | Etalab 2.0 | Paving, both ends of the square |

## 3. How it was measured

- **Plan:** IGN building outlines. Ends of every front agree with the photos.
- **Fronts:** two 360° photos, their tilt solved from level lines (foot, balcony, gutter) on the west side, then laid square to the wall. Spread about 0.3 to 0.5 m.
- **Roofs:** IGN laser heights read 24 to 25 m six to eight metres behind the front. The photos give the same.
- **Column:** 44.3 m high, about 3.6 m in diameter, statue 3.5 m, spiral of 22 turns ([French Wikipedia](https://fr.wikipedia.org/wiki/Colonne_Vend%C3%B4me)). The parts between are shares of that height read from photos.

## 4. Sizes (m above the paving)

| Element | Size | Label |
|---|---|---|
| Bays | 12 on each half of the long sides, 10 on each short side, 5 on each cut corner; about 3.65 wide | Counted (photo, plan) |
| Arches | 2.0 wide, crown 6.6; 2.7 wide under the pediments | Measured (photo) |
| String course | 7.35 to 7.75 | Measured (photo) |
| Tall windows, upper windows | 8.05 to 12.05, 13.65 to 15.85, both 1.4 wide | Measured (photo) |
| Pilasters | 8.85 to 16.35 | Measured (photo) |
| Gutter, roof edge | 18.6, 23.9 | Measured (photo, laser) |
| Attic windows | round-headed and oval in turn | Observed |
| Pediments | 6: four cut corners, middle of both long sides | Observed |
| Pedestal, shaft, gallery, statue | to 6.75, 7.35 to 36.1, 37.4, 40.8 to 44.3 | Total published, rest Inferred from photos |
| Railing round the column | on the raised yard, about 1.3 high | Observed, line Inferred |
| Lamps | 55 posts at the city's own positions, three lanterns each | Positions Measured, shape Observed |

## 5. Gaps

- The spiral shows invented soldiers, horses and guns, not the real 76 scenes. The way it climbs (to the right) follows Trajan's Column [Inference].
- The reliefs on the pediments and pedestal repeat one design. In reality each differs.
- Shop names, brand blinds, the low granite bollards and the railed car park entrance are missing.
- Side-street returns have six bays each: length measured, number of bays Inferred.
- The square's houses are cut to one height behind their fronts, so back wings are lower than in reality. This shows only from the air.
- Paving uses the game's grey cobbles. The real setts are larger and laid in a square grid.

## The Ritz, numbers 15 and 17 (24 December 2026)

The uniform stone front was right; everything that makes the hotel known was missing. Added in `src/vendome.js` from Panoramax photos of 25 June 2024 (85d3c619, 5f604c6a, e9189436, 9691b9e0), laid square to the wall and counted from the ministry's pediment: two windows, four doors under white domed awnings with two bracket lanterns between them, four windows, the blue door of the Ritz Club & Spa, and the jeweller Graff at the corner. Also the French and European flags, the gilt suns of the balconies, the clipped trees in tubs, plates 15 and 17. Name and place of the hotel: OpenStreetMap ("Le Ritz").

- Simplified: the masks on the keystones stay plain, the suns are drawn on every balcony of the hotel only.
- Second pass the same day, after the author still could not find the hotel: five dark blue medallions with the name and a gilt crest beside the flags, larger lit lanterns, doors and windows lit from inside, the name on each awning, blue ropes on steel posts before the door. The lettering inside the medallions is not readable on the photos: the word "Ritz" there is [Inference].
