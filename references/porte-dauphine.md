# Porte Dauphine | the start in the périphérique

The author's request, 22 December 2026: start "in the périphérique tunnel right before the onramp of porte dauphine, like in the film", and set the landing page in the lettering of the film's title card.

## Sources
- **The author's five film stills** (Arte broadcast), sent in the chat. Looked at only. Not stored in the project, no pixel of them is in the game.
- **IGN BD TOPO** (`data/raw/troncons.json`): centrelines, lane count, width and height of every carriageway, including those below ground.
- **City of Paris plan de voirie**: edge of the wall, slip road and carriageways. It leaves a hole where the slip road climbs.
- **IGN RGE ALTI**: ground height. It blurs each tunnel mouth into a slope about 20 m long.
- **OpenStreetMap** (ways 85552458, 616643415, 85552465, 14348382, 14036404, 874587076, 8416264): which carriageways are covered and where the slip road leaves.

## What is built, and on what evidence

| Part | Evidence | Label |
|---|---|---|
| Line of the covered carriageway, four lanes, 14 m | IGN | Measured |
| Its floor, 40.1 to 41.2 m | Open carriageway beside it, RGE ALTI | Measured beside it, Inferred inside |
| Its mouth, at 48.86940, 2.27125 | City survey edge, OpenStreetMap and the middle of the RGE ALTI slope agree | Measured |
| Tall wall on the right, about 7 m at the mouth, sinking as the road climbs | Edge: city survey. Height: RGE ALTI. Still 3 shows the same wall with trees on top | Measured, Observed |
| Pale smooth concrete on the wall, kerb at its foot and round the nose, pale painted wedge where the road divides | Still 3 | Observed, sizes Inferred (kerb 14 cm, wedge 24 m) |
| Slip road, 9 m wide, 41 to 46.5 m | IGN heights, edges of the neighbouring survey surfaces | Measured |
| Two underpasses side by side ahead, lit yellow | Lines: IGN. Yellow light: stills 2 and 3 | Measured, Observed |
| South mouths of the underpasses | RGE ALTI puts them 12 m further than IGN and OpenStreetMap. RGE ALTI kept | Conflict, Inferred |
| No light inside the starting tunnel | Still 2 | Observed |
| Mast, white "Pte DAUPHINE" panel, blue parking and fuel panels | Still 3. Position read against the start of the slip road | Observed, position Inferred. **1976, not today** |
| Inside height 5.0 m and 4.5 m, lamp spacing, wall finish, railing on the wall | None | Inferred |

## Simplified
- Behind the surveyed 137 m, the starting tunnel goes on for 162.5 m that are **invented**: one even bend with a lamp every 12.5 m, so that the menu can drive through it for ever. In reality the tunnel opens again about 65 m further back.
- The exact spot where the film's first frame was shot is unknown. The clock starts at a white line 250 m inside the mouth; the car is already rolling there.

## Lettering
The title card looks like Optima [Inference, from letter shapes]. Apple devices carry Optima, so the page uses it there, slightly thickened to match the card. Elsewhere it falls back to Libertinus Sans (SIL Open Font License, `assets/fonts/`), embedded in the page.

## Compared with the stills
Side by side: `data/raw/references/porte-dauphine/film-and-game.jpg` (outside Git), made from the author's stills and `node test/dauphine.mjs <label> still4 still5 square foch`.

- **The light differs on purpose.** The film has a flat grey dawn, the game a low sun ahead. The author, 22 December 2026: "Keep the sunrise."
- **Cobbles kept.** Stills 4 and 5 look smooth, but OpenStreetMap records granite setts today on part of the square, Avenue du Maréchal Fayolle and part of Avenue Foch.
- Still different: trees are rounder and sparser than in the film.
