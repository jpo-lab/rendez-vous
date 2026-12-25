# Left Bank | Survey register, 20 December 2026

[One row per mapped footprint](left-bank.csv) · [9–17 bis](voltaire-review.html) · [19–27](voltaire-west-review.html) · [Survey workflow](block-workflow.md)

The author chose the Seine between Pont Alexandre III and Pont de Sully, bounded to the south by Rue de Sèvres, Saint-Sulpice, Rue de Vaugirard and Rue des Écoles. The choice was to build only supported details, leave gaps plain and continue in batches. Montmartre follows this work.

## What is counted

`node tools/left-bank.mjs` reads the baked IGN footprints, road centrelines and Ville de Paris arrondissement polygons. It uses the longitude of the Left Bank end of each bridge, and the 5th, 6th and 7th arrondissement outlines at the river. Short connections follow Rue du Vieux-Colombier, the north of Place Saint-Sulpice, Rue Saint-Sulpice, Rue de Tournon, Boulevard Saint-Michel and Rue des Fossés-Saint-Bernard. Boundary streets split at their centrelines. A footprint is in scope when its mean vertex position or a street wall midpoint is inside. Check border cases individually before modelling.

| District | Map footprints |
|---|---:|
| 7th | 2,398 |
| 6th | 1,787 |
| 5th | 926 |
| Total | 5,111 |

3,652 have at least one mapped street or visible wall. A parcel can have several address points or several footprints. These counts are not counts of homes or distinct addresses. Column map_index refers to the 20 December 2026 bake. Recheck coordinates after any rebake. street_wall_indices identifies exterior s and v edges, including short returns. Blank values mean no such wall. APUR codes are period classes, not measured architectural details.

## Batch log

| Address | Map index and street edge | Status |
|---|---|---|
| [11 Quai Voltaire](11-quai-voltaire.md) | 26884, edge 5 | Gate, two shops and five upper bays ready for review. |
| [13 Quai Voltaire](13-quai-voltaire.md) | 26885, edge 41 | Narrow quay front ready for review. The separate rear edge 11 is outside this sheet. |
| [15 Quai Voltaire](15-quai-voltaire.md) | 26887, edge 11 | Bay, entrance, gallery and shop grille ready for review. |
| [17 and 17 bis Quai Voltaire](17-quai-voltaire.md) | 26889, edge 31 | One façade with gallery at left and blue door at right, ready for review. Door numeral unresolved. |
| [9 Quai Voltaire](9-quai-voltaire.md) | 26883, edge 6 | Four circular windows and a numbered timber gate, ready for review. |
| [19 Quai Voltaire](voltaire-west-26914-11.md) | 26914, edge 11 | Six window axes, flower boxes and canopy. Entrance partly hidden. |
| [21 Quai Voltaire](voltaire-west-26913-20.md) | 26913, edge 20 | Gallery, grille, wide upper window and curved dormer caps. |
| [23 and 25 Quai Voltaire](voltaire-west-26902-15.md) | 26902, edge 15 | Two gates, gallery fronts, boarded bay and fourteen principal axes. |
| [27 Quai Voltaire](voltaire-west-26904-6.md) | 26904, edge 6 | Gallery, restaurant and earlier roof silhouettes. Side street unverified. |

Nine quay fronts across eleven street numbers are ready for review. No footprint has passed every benchmark check. Other buildings keep their previous treatment. Photographs stay in the local comparison only. Review brand use before publication.

### Second batch, 20 December

The [IGN reverse result](https://data.geopf.fr/geocodage/reverse?lon=2.331637&lat=48.858665&index=address&limit=8) places two addresses on edge 31 of 26889. The gallery listing, number positions and continuous balcony support a shared building. CVB’s photograph confirms the 9 tablet beside the wooden gate on edge 6 of 26883. See the sheets for source links and registration limits. The projection command is `node tools/voltaire.mjs --next` using the local images and Panoramax metadata in data/raw/references/left-bank.

### Block pilot, 20 December

[Review notes](voltaire-west-checks.md). Four more mapped fronts cover 94.46 m, bringing total partial coverage to 152.10 m. Seven further candidate edges are queued for verification, four in [the east](voltaire-east.json) and three [across Rue de Beaune](voltaire-beaune.json). These add 144.47 m of potential survey length only. Check the small split edge on building 26960 separately.
