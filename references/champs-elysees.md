# Named buildings of the Champs-Élysées: source sheet

Modelled 23 December 2026, as they stand today. Code: src/champs-north.js, src/champs-south.js, src/champs-kit.js, src/low-blocks.js. Photos (Wikimedia Commons, comparison only, never in the game): data/raw/references/champs/, codes below. Distances: p = metres from the Arc de Triomphe, q = metres north of the avenue's middle line.

Outlines come from the IGN map, heights from the IGN laser survey (Measured), unless stated.

## 1. Hôtel Landolfo-Carcano, Qatar embassy, 1 Rue de Tilsitt (p 125 to 156, north)
| Feature | Value | Evidence |
| --- | --- | --- |
| Heights | cornice about 16 m, roof 20 to 22 | Measured |
| Avenue front | arched ground floor with white shutters, pedimented first floor with one long balcony, guard rails above, garlands, crested cornice, pedimented dormers | Observed q1, q3, q4 |
| Order of windows and narrow niches | window, niche, three windows, niche, window | Observed q3, q4; right niche Inferred |
| Court on Rue de Tilsitt with a round glazed bay | | Observed q2, simplified: hidden from the avenue |
| Étoile front, six windows | | Count Inferred from q1 |

## 2. Publicis, 133 (p 157 to 216, south)
| Feature | Value | Evidence |
| --- | --- | --- |
| Heights | glass wall 22 m over the pavement, set-back floors 26.6 and 30 m | Measured |
| Glass wall, dark edges, glass canopy, roof trees, "PUBLICIS" | | Observed u1 (July 2026), u2, u4 |
| Steel and glass nets at the corner and along the avenue | a tall one round the corner, two low sails | Observed u1, u2, u4. Exact curves Inferred. Drawn as fine steel nets: the glass panes are left out |

## 3. Maison du Danemark, 142 (p 278 to 298, north)
Seven bays, four floors of wide windows, gilt lettering, set-back top floor, dark awning of Flora Danica, two flags: Observed d1, d2. Heights 23, 26 and 30 m: Measured. The game drew a blank box here before. Number of floors hidden by the trees in d2: Inferred from d1 and the height. Open in September 2026 ([Sortir à Paris](https://www.sortiraparis.com/en/news/heritage-days/articles/351279-journees-du-patrimoine-2026-visitez-la-maison-du-danemark-sur-les-champs-elysees-a-paris)).

## 4. Former Élysée Palace hotel, 103 (p 350 to 434, south). Georges Chedanne, 1898
| Feature | Value | Evidence |
| --- | --- | --- |
| State today | the giant metal trunk that hid it was taken down at the end of November 2026; the stone front shows again, works go on inside | [Sortir à Paris](https://www.sortiraparis.com/loisirs/shopping-mode/articles/286591-louis-vuitton-sur-les-champs-elysees-la-malle-geante-a-disparu-que-reserve-le-batiment-pour-2027). No photo after the removal found: cleaning, new signs or new openings are **Unknown** |
| Height | flat roof 26.8 m | Measured, during the works |
| Corner on Rue de Bassano | tall arch, three windows, curved gable with a clock, two urns | Observed e1 (2012). Gable top about 29.5 m: Inferred. HSBC's sign left out |
| Avenue front | nine arches with carved round windows between them, crowned attic windows | Observed e2, e3, e5. Nine bays Inferred from the arch spacing in e2 |
| Corner on Rue Galilée, back | | Not seen: plain |

## 5. The Lido's building, 116 bis (p 443 to 453, north)
Folded bands of pale stone and dark glass, four folds wide: Observed l1 and the aerial photo. Six floors drawn: Inferred, trees hide the lower ones. Set-back top floor: Observed l1. Lettering and entrance today: **Unknown** (photos of 2011 and 2014). Posters left out on purpose.

## 6. Fouquet's, 99 (p 515 to 548, south)
| Feature | Value | Evidence |
| --- | --- | --- |
| Heights | about 22 to 23 m. The map says 7.7 m, which is the small court behind | Measured |
| Cut corner, two iron balconies, round dormers, red canopy, gilt lettering, box hedges, red carpet | | Observed f1, f2, f3 |
| Canopy outline | | Measured (map) |
| Number of bays: 10 and 8 | | Inferred from the length |

## 7. Galeries Lafayette, 52 to 60 (p 868 to 941, north)
Giant flat pilasters with scrolls, dark metal windows, low top floor, wide cornice, rounded corner with the great window: Observed g1, g2, g4. Heights 23.3 m, then 31 and 35 set back: Measured. Corner dome: seen from above only, shape Inferred. Eleven bays: Inferred. Open in June 2026 according to a sponsored article of [Sortir à Paris](https://www.sortiraparis.com/en/what-to-do-in-paris/shopping-fashion/articles/76536-galeries-lafayette-champs-elysees-a-luxurious-fashion-beauty-and-food-haven-on-paris-s-most-beautiful-avenue).

## 8. Hôtel de la Païva, 25 (p 1039 to 1056, south). Pierre Manguin, 1865
House set back 10 m behind a restaurant terrace: Measured. The map gives one block 9.4 m high at the pavement. Three middle windows with a carved balcony, twin arched windows in the wings, balustrade, round windows in the roof, hedge on a wall, pillars with heads, green and gilt gate: Observed v1, v2 (2008, 2009). Carving simplified. State today: **Unknown**.

## Kiosks and terraces with the wrong height
The map gives small blocks the height of the building behind them. This drew a 21 m tower on the pavement near Fouquet's. 53 such blocks within 70 m of the route now follow the laser (src/low-blocks.js). The block near Fouquet's stands under a tree, so its 3.2 m is Inferred. What each kiosk looks like is **Unknown**: plain small blocks.

## Conflicts
- Map against laser: heights of Fouquet's, the Païva, Danemark and the Lido's building. The laser wins.
- e1 shows a mansard roof; the laser and the aerial photo show the roof under construction. The older roof is drawn.
- Neighbouring buildings keep their generic fronts (façades on hold).

## The avenue between the houses (24 December 2026)
The four best street photos of 2 December 2025 (Panoramax f0a2fffd, e7e52a57, 05560eb8, c2e6d1f0) were laid flat, seen from straight above, and measured against the rows of trees in the city's survey. q = metres from the avenue's middle line.

| Feature | Value | Evidence |
| --- | --- | --- |
| Rows of trees | q 15.6 and 25.3, both sides | Measured (city survey) |
| Slabs between the rows | q 17.5 to 23.5: strips 0.6 m wide across the avenue, a dark piece 0.19 m thick every 1.08 m in every second strip | Measured on the flat photos, about 5 cm |
| Dark bands | q 17.1, 23.5, 26.2, 27.0, 34.5, each 0.35 to 0.4 m wide; one pair across, 1.2 m either side of each inner tree | Measured on the flat photos, about 15 cm |
| Beige setts | 11 by 22 cm, in the tree strips and along the houses | Observed b5a71f51, 3385ad32 |
| South side | mirror of the north. 1692c37b shows the same setts, dark band and edge strip there | Inferred |
| Ivy rings | 1.9 m across | Measured on the flat photos |
| Trees | clipped into a tall wall, pale mottled trunks, crown from about 4.4 m | Observed cc78afe8, d15aaf3c (May 2025). Tree heights from the city list |
| Lamps | wide moulded foot, fluted column, crowned lantern; about 5 m against the people beside them, the list says 4 m | Observed 3385ad32, 21443c2f; height Inferred, about 0.5 m |
| Stairways | 14, outlines from OpenStreetMap. Metro: stone balustrades. Car parks: solid parapet, dark slit under the coping | North side Observed b5a71f51, da5b79dd, cfa7d5de, 7fcb4788, 35a8e05b, 43981c02. South side Inferred |
| Way down to the Étoile tunnel | q 17.2 to 25.5, p 194 to 251 | Measured (survey); look Observed 5d8dab28, a57b4622. Depth Inferred. Closed to the car |
| Morris columns | p 436, 723 and 827, north side | Observed; place about 1 m. Posters left blank |

Not drawn: the raised kerb of the cycle lane, benches, bins, bus shelters, banners, news stands beyond the map's blocks, columns of the south side (none seen in the photos at hand).

## East corner of Rue Balzac, numbers 124 and 122 (24 December 2026)
Drawn in src/balzac-corner.js; side walls on Rue Balzac are records in src/fronts/champs-side.json. s = metres along the houses from the corner, d = metres in front of them.

| Part | Value | Evidence |
| --- | --- | --- |
| Corner house | Hôtel del Castillo, 2 Rue Balzac, also 124 Champs-Élysées; built 1856, let to Hutchinson from 1918 | Reported by one source: [americanaristocracy.com](https://americanaristocracy.com/houses/l-hotel-del-castillo). The small letters on its wall in cf68357f are hard to read; that they say HUTCHINSON is Inferred from this source |
| Its front | no shop: bossed base with cellar windows, jointed ground floor, first floor with small balustrades, triple window at s 6.9 with balcony, attic storey, slate roof | Observed c03fbd3a, 978dd431, 4e172357, df2e8d46 (May 2025), 377d9031 (2023) |
| Window places | avenue s 3.2, 6.9, 10.6, 16; Rue Balzac: one window, then four close together, the last with the street door | Fitted from five photos, about 0.5 m |
| Heights | eaves 18.4 above the middle of the pavement, roof about 20.7 | Laser survey, eaves about 0.5 m |
| Number 122 | canopy at 8.1, 3.4 m deep; plain floors to 17.9, then set back; top 28.7 | Laser survey; look 867389a5, 216fc6ec, 11c7132c. The storey heights between are Inferred |
| Its shops | Brasserie des Champs (new name in January 2025, Bistro des Champs in 2023), Quick, Café George V next door | Observed 11c7132c, 867389a5, 9b97eeb4 |
| Two terraces | s 9.5 to 36 and 37 to 47.3, d 12.7 to 19.3; green pitched roofs, cream boards, leaning posts | Places from the IGN aerial photo; look cd88f1b7, b4d69d6e; the second still there on 2 December 2025 (b5a71f51). Heights (2.4 under the boards, 4.5 at the ridge) Inferred |
| Court gate, brick house | gate with a stone gable, then a brick house with stone dressings, eaves about 10 | Observed cf68357f, a87e6f2f; laser. Ground floor of the brick house Inferred |
| West side of Rue Balzac | return of the BVLGARI front, cinema Le Balzac at number 1 | Observed 5914868e, ee2a3ac6; upper floors Inferred |

Not drawn: letters of the menu boards, sun blinds, the bicycles and scooters on Rue Balzac. Photo ids are the first eight characters on Panoramax.
