# Avenue du Général Lemonnier | the underpass below the Tuileries

The author's request, 23 December 2026: the tunnel that runs north from the end of Pont Royal through the Jardin des Tuileries, drivable both ways. It exists: it is the Avenue du Général Lemonnier, which goes below the terrace between the Louvre and the garden and comes up at Rue de Rivoli.

**The name.** IGN gives the official name "Tunnel des Tuileries" to another tunnel, the one on the quay (voie Georges-Pompidou). The search box offers "Tunnel des Tuileries, avenue du Général Lemonnier" the name of the street.

**Switch.** `LEMONNIER` in `src/lemonnier.js`. With `false` the ground, garden and collisions are the ones from before.

## Sources
- **City of Paris plan de voirie**: outline of the carriageway below ground, the hall on the east side, the traffic island, and two surfaces "Rampe type souterrain" (the ramps).
- **IGN BD TOPO**: centrelines, position -1, lanes, widths, direction.
- **IGN RGE ALTI**: height of the ramps and of the terrace. It blurs the edges of the ramps by up to 14 m, as at Porte Dauphine.
- **OpenStreetMap**: ways 14882405, 655981043, 655981041, 655981044, 132822706.
- **Photographs on Panoramax** (CC-BY-SA 4.0, looked at only, none in the game): drive through by benoitdd, 23 May 2025, 360 degrees; drive in from the south by jerome92370, 6 April 2024; walk over the terrace by Nzau, 3 July 2024. List with places: `data/raw/references/lemonnier/meta.json` (outside Git).
- **Wikipédia**, "Avenue du Général-Lemonnier", read 24 December 2026: opened around 1877 as Rue des Tuileries, then at ground level; underground for most of its length today; "conduite à gauche partielle" (partly driven on the left).

## What is built, and on what evidence

| Part | Evidence | Label |
|---|---|---|
| Course: 169 m covered, ramps of 45 m (south) and 47 m (north), bearing 25 degrees | City survey | Measured |
| South mouth 48.86162, 2.33058; north mouth 48.86299, 2.33156 | City survey | Measured |
| Width 13.4 m at the mouths, 18 m in the middle, hall 35 m wide on the east side | City survey | Measured |
| Road at the mouths 30.05 m, ramps up to 34.0 m (south) and 33.55 m (north), steepest 10 per cent | RGE ALTI, checked on the level coping in the photos | Measured |
| Road inside, 29.0 m | Angles in the photos | Inferred, within about 0.4 m |
| Ceiling 34.5 m: 4.4 m clear at the mouths, 5.5 m inside | Angles in the photos | Inferred |
| Terrace above, 35.0 to 35.4 m | RGE ALTI | Measured |
| Three lanes north on the west side, one lane south on the east side, driven on the left | IGN, OpenStreetMap, no-entry plate over the east lane, Wikipédia | Measured, Observed |
| The lane south passes east of the traffic island, through the hall | IGN | Measured |
| Ramp walls: pale grey slabs, dark upright slots, pale coping, dark railing 2 m high with a low hedge behind it, narrow ledge at the foot | Photos | Observed, sizes Inferred |
| Railings about 2.7 m high with gilded points across the tops of the ramps, instead of the bare walls the game had there | Photos; line: city survey | Observed. The gates in them are drawn shut [Inferred, early morning] |
| Beam over each mouth with a hedge on top; plates CONCORDE, OPÉRA, P and no entry (south), P and three no entry (north) | Photos | Observed. The real parking plate is wider and has small text that cannot be read: a plain P here |
| Grey slabs for the first 13 m, then brown stone panels in bays of about 1.5 m under a band of bare concrete | Photos | Observed, bay width Inferred |
| Stained concrete ceiling, two rows of yellow lamps, three jet fans 30 m from the south mouth | Photos | Observed, spacing Inferred |
| Traffic island, three round pillars | Island: city survey. Pillars: photos | Measured; places of the pillars Inferred |
| Arrows on the three lanes at the south end | Photo at 18 m | Observed |
| Car park entrance in the hall, closed by a shutter | Entrance: city survey, photos. Shutter | Shutter Inferred (nothing is built behind it) |

IGN's own road heights (28.1 to 28.6 m inside) lie about 1.5 m below what the photos and the laser survey show. They were not used.

**Real rules** (OpenStreetMap): one-way in each carriageway, 30 km/h, local traffic and permit holders only, lit day and night. The game lets the player drive either way in any lane, as the author asked.

## 1976
[Unverified] The avenue was still an open street in 1976: Wikipédia says it was opened at ground level and does not date the underpass. No source with the date was found. The tunnel is therefore today's Paris, like the pyramid.

## Left out or simplified
- Lorries parked in the hall, the traffic lights of the car park, the doors in the grey walls, small writing on the plates.
- No traffic drives through: the game's cars stop at the mouths, as they did before.
- Moving sun and sky do not reach inside: light is painted into the walls from the lamps, brighter near the mouths.

## Tests
`node test/lemonnier.mjs <label> [view ...]` pictures. `node test/lemonnier-drive.mjs [through|slow|inside|walls|above|parapets]` drives.
