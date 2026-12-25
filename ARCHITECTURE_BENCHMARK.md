# Architecture benchmark

The standard for every architectural request in this game: a façade, storefront, monument, roof, doorway, gate, passage, bridge, square or whole street, anywhere on the map. Read it in full before starting, and work through the seven steps in order.

## Perceptual accuracy comes first

**Can someone who knows Paris identify this place from the moving bumper view, and does the impression hold when the car stops?** Compare with real Paris from the same direction. Judge the corner as a whole, including the pavement and the adjoining buildings. A recognisable building in an empty or repetitive street still needs work.

Use the author’s four West Village Simulation stills (21 December 2026) as a quality reference. Compare the wide intersection and close storefront for depth, the real and rendered corner for recognisable details, and the aerial view for the distribution of light. Use Paris sources for every place-specific decision. The stills establish no software or production method.

**Two independent verdicts.** Use the seven steps below for both. A visual pass never certifies dimensions.

- **Driver’s view (default).** Use surveyed geography, dated photos and observed counts. Prioritise sight lines, silhouette, street-level identity, materials, lighting and motion. Label approximate depths, finishes and arrangements as Inferred, with a reason. A missing centimetre measurement alone does not block a perceptual pass. Record missing views and keep them open. Never override a known dimension for effect.
- **Measured replica.** Also apply every numerical tolerance, source, overlay and pass criterion below. Use this for requested exact reproductions and landmark surveys. Report the driver’s verdict separately even if the survey is incomplete.
- **Shared improvements.** Test a reusable change on one documented corner, then on Avenue Foch, Guichets du Louvre, Opéra Garnier and Rue Norvins before scaling. Use the existing city generator elsewhere. Do not overwrite surveyed façades or transfer one shop’s identity to another.

### Driver’s review card

Record **Pass / Rework / Unverified** for each row with a view or test result. No averaging. First review the unlabelled approach before looking at the close-up. Record the author’s recognition separately from technical checks.

| Check | Evidence required |
|---|---|
| Recognition and geography | Match the approach and reverse view to street photos. Check the street width, bend, skyline, prominent openings and corner silhouette. Name the five cues that identify this place. |
| Street-level identity | Compare the storefront divisions, lettering, awnings, kerbs and street furniture. Distinguish adjoining businesses. Reject repeated, interchangeable displays and invented branding. |
| Depth and materials | Look along the frontage in both directions. Recesses, frames, reflections and interior objects should move relative to each other. Examine stone, glass, metal and fabric under neutral light for scale, wear and obvious tiling. |
| Light and contact | Repeat at dawn. Check that shadowed landmarks stay legible, furniture meets the ground, and light reaches nearby surfaces with credible falloff. Avoid glowing flat rectangles. |
| Motion and play | Drive past both ways at road speed. Check for flicker, popping, floating objects, obstructed paths and unexpected collisions. Compare matched High 1280 × 720 runs against 60 frames per second. Separate stationary from moving results and record load time. |

Save lightweight static comparisons with real, before and after views. State any mismatched camera, date or exposure. To pass, all five rows need evidence and the author must recognise the place. Missing captures or driving tests stay Unverified. Prioritise the largest visible discrepancy and repeat the same views after each change.

## Ground rules

1. **Research first, code last.** No modelling before the feature sheet (step 4) exists.
2. **Never invent.** A detail without evidence is left plain, labelled, and reported. No made-up shop names, statues, ornaments or window displays.
3. **Count, do not calculate.** Bays, storeys, windows, dormers, columns and steps come from counting in photos. Never derive them by dividing a wall by a typical width.
4. **Measure, do not eyeball.** Dimensions come from step 3 or from a named published source.
5. **One building, one record.** Never spread one building's details over its neighbours. A street is a series of individual buildings, each with its own sheet.
6. **Irregularities are the likeness.** Keep the off-centre door, the blocked window, the odd bay width, the drainpipe, the mismatched shutter. Do not tidy or mirror them.
7. **No random variation** on anything covered by this benchmark. Chance is for buildings nobody has asked about.
8. **Show today's Paris** at dawn, unless the author names another date. Where photos disagree, the most recent clear one wins.

## Evidence labels

Every entry in a feature sheet carries one:

| Label | Meaning |
|---|---|
| **Measured** | Calculated from two or more photos, or taken from a named published dimension |
| **Observed** | Clearly visible in a dated photo: a count, shape, colour, material or text |
| **Inferred** | Deduced from a similar part or a partial view. Say from what |
| **Unknown** | No evidence. Left plain and reported to the author |

## Step 1 | Pin down the item

- Record the address, coordinates, the sides visible from the street, and where the item starts and stops.
- Find it in the game: which footprint, which walls, which code draws it now. Check for existing hand-made work to preserve.
- Save "before" pictures from fixed positions (step 6 reuses them).
- If the request could mean two different buildings or areas, ask. Otherwise proceed.
- For a street or square, list every building, work through them in batches, and report how many have received the full treatment.

## Step 2 | Find the images

**Minimum set before moving on:**

| View | Purpose |
|---|---|
| Straight-on, from at least two camera positions | Measuring |
| Oblique from the left and from the right | Depth of balconies, recesses and cornices |
| Each corner and side wall seen from the street | How the front turns and meets its neighbours |
| Roof and top storeys, usually from across the street | Dormers, chimneys, cornice |
| Ground floor close up | Doors, joinery, signs, ironwork |
| Along the street in both driving directions | What the player sees |
| A second date | Separates permanent features from scaffolding, sales posters and parked vans |

Record the date, author, licence and link of every image used. Zoom into the full-size file: thumbnails hide the details that matter. Look at each image and write down what is there; a search result's title proves nothing.

**Where to look** (access checked 2026-12-20):

| Source | Good for | Access |
|---|---|---|
| the author's own photos and memory | Close detail, atmosphere, corrections | Ask for specific missing views |
| [Panoramax](https://panoramax.fr) | Street photos with position and direction, many of them 360° | Works without a key: `api.panoramax.xyz/api/search?bbox=W,S,E,N&limit=1000` |
| [Wikimedia Commons](https://commons.wikimedia.org) | Sharp detail, monuments, upper floors | Works: search by coordinates (`geosearch`) |
| Official site of the monument, architect, shop or owner | Published dimensions, restoration notes, current branding | Web search |
| [POP / Mérimée](https://www.pop.culture.gouv.fr) | Heritage descriptions and dates | Open in the browser |
| Gallica, Paris Musées | Old photos, engravings, architects' drawings | Refuse scripts; open in the browser |
| [Paris terrace permits](https://opendata.paris.fr/explore/dataset/terrasses-autorisations/) | Business name, address, terrace length and width | Works, updated daily |
| APUR BDCOM 2023 | Which type of shop stood where | Listed on hub.arcgis.com. [Unverified] contents not opened |
| OpenStreetMap | Shop names, entrances, 3D parts | Overpass servers failed on the day; retry |
| IGN address service | Exact position of a street number | Works: `data.geopf.fr/geocodage/search` |
| Files already here: `data/paris.json.gz`, `data/raw/` | Footprints, heights, kerbs, LiDAR roofs, building age | Local |
| Google Street View | Looking only, to settle a doubt | Never download, measure from or copy into the game |

**A shop needs its own check.** Tenants change. Confirm the current name with a photo from the last 24 months or the shop's own site. If neither exists, label the name Inferred and tell the author.

**Stop searching** when the minimum set is complete, or when three further sources add nothing. Then list the missing views and ask the author for those exact photos. Continue with the parts that are covered.

**Ask the author first** before a paid source, a new account, or downloads beyond about 200 MB for one request.

## Step 3 | Measure

Flatten the street photos onto the surveyed wall to get a straight-on drawing with a one-metre grid, then solve positions from several photos. The method and its tested accuracy are in the appendix.

- **Use at least two photos taken 5 to 10 m apart.** One photo gives convincing but wrong sizes if the wall is not exactly where the map says.
- **Solve for the real wall position.** The map outline can follow an overhang instead of the wall.
- **Cross-check the total.** Bays, piers and ends must add up to the surveyed width. If they miss by more than 2%, find the error before building.
- **Measure heights separately:** kerb, shop sign, each floor line, cornice, gutter, ridge, chimney tops. The map stores one height per building and does not say which of these it is.
- **Account for the slope.** Measure from the pavement at both ends.
- For monuments, start from published dimensions and use photos for the remainder.

**Measured replica tolerances.** Keep these as targets for the driver’s view and report unresolved differences separately.

| Feature | Tolerance |
|---|---|
| Counts (bays, floors, windows, panes, dormers, columns, steps) | Exact |
| Position along the wall | 10 cm |
| Height of floor lines, cornices and openings | 15 cm |
| Width and height of doors, windows and signs | 5 cm |
| Depth of recesses, balconies and cornices | 10 cm |
| Mouldings, glazing bars, railings, lettering | 3 cm, with the right profile and pattern |
| Overall width, and joins with neighbours | 2%, with no gap or overlap |

Where the photos cannot support a tolerance, record the real uncertainty in the sheet. Do not claim the target.

## Step 4 | Map the features

Write `references/<item-name>.md` before modelling. Keep reference photos in `data/raw/references/<item-name>/`, which stays out of Git.

The sheet contains, in this order:

1. **Identity:** address, coordinates, date depicted, architect and year if sourced.
2. **Images:** link, date, author, licence, and what each one shows.
3. **Flattened elevation** of each visible side, with the grid.
4. **Structure:** the sequence of bays and floors, left to right and bottom to top, with sizes.
5. **Feature table:** one row per element.
6. **What makes it recognisable:** the five to ten features a Parisian would notice first. These are built first and checked hardest.
7. **Gaps:** everything Inferred or Unknown.

| ID | Element | From left (m) | Above pavement (m) | W × H (m) | Depth (m) | Shape and pattern | Material and colour | Source | Label |
|---|---|---|---|---|---|---|---|---|---|

**Go through every line that applies. Write "none" where the real building has none, so that an omission is a finding and not an oversight.**

- **Massing:** outline, setbacks, corner type (square, cut, rounded), party walls, height against neighbours.
- **Wall:** stone coursing and joint lines, rustication, brick bond, render, pilasters, quoins, string courses, soot, stains, repairs.
- **Openings:** shape of the head, surround, keystone, pediment, sill, depth, frame colour, number of panes, shutters (type, colour, open or closed), curtains and blinds.
- **Balconies and ironwork:** which floors, continuous or single, slab thickness, brackets, railing pattern, projection, return at the ends.
- **Cornice and roof:** profile, dentils, gutter, roof shape and slope, slate or zinc, dormers, skylights, chimney stacks and pots, aerials.
- **Ground floor:** plinth, carriage doors, fanlights, steps, gratings, cellar openings, house numbers, intercoms, plaques, street signs.
- **Storefront:** division into bays, pilasters, fascia, exact wording, typeface, letter height, logo, projecting sign, door position and swing, handle, glass divisions, stall riser, awning (shape, projection, fringe, text), shutter box, window display, interior seen through the glass, menu case, terrace furniture, planters, heaters.
- **Sculpture:** position, size, silhouette and pose of each figure. A silhouette that is wrong at 20 m is worse than a plain block.
- **Passages, gates and bridges:** vault type, arch curve, clear width and height, soffit, piers, lamps, paving.
- **Fixed street items in front:** lamps, bollards, railings, trees, kerb height, signs.
- **Light at dawn:** lamps, lit windows and signs, and how the stone takes low sun from the east-north-east.

## Step 5 | Build it in the game

- **Work from large to small:** outline, floors and bays, openings, projections, joinery, lettering, wear. Compare with the photo after each stage.
- **Enter the measured numbers** from the sheet, in metres, with the sheet named in a comment. One data entry per building; shared code for shared parts.
- **Real geometry** for anything that stands out or sits back 5 cm or more and can be seen within 30 m of the road. Shallower relief goes in the normal and relief maps.
- **Curves look curved.** No visible straight segments on arches, vaults or columns from the driving line.
- **Texture sharpness:** at least 100 pixels per metre on ground floors, and 200 for lettering and anything within 5 m of the car.
- **Materials respond correctly:** glass reflects, stone stays matt, zinc and brass differ from paint. Set base colours from several photos in different light, not from one sunny shot.
- **No visible repetition.** Two neighbouring windows may share a frame, but not the same curtains, stains or display.
- **Lettering is exact,** accents and spacing included. Use a logo file from the author or the owner's published artwork, stored in `assets/logos/`. Note each real brand in the sheet so it can be reviewed before any public release.
- **Photos are references only.** Never put their pixels into the game without the author's approval and a licence check.
- **Open, shut, lit or dark at 5 a.m.** is rarely documented. Choose the likeliest state, label it Inferred, and tell the author.
- **Place it in the map properly:** joins with neighbours closed, foot following the slope, generic decoration removed behind it, trees and lamps left at their surveyed positions. If the real wall differs from the map line, model the real wall and check the joins.
- **Collisions** follow the solid parts at car height. Openings the real car could drive through stay open.
- Follow the existing pattern: `src/landmarks.js` (monuments and the drawing kit), `src/businesses.js` (shops), `src/fronts.js` and `src/guichets.js` (street ensembles), `src/world.js` (where they plug in).

## Step 6 | Compare with the real thing

1. **Photo match.** Place the game camera at the reference photo's position, height, direction and field of view. Put the two images side by side.
2. **Elevation match.** Take a straight-on view of the model at the same scale as the flattened photo, overlay them and measure the differences against the table in step 3.
3. **Driver's view.** Capture the bumper camera on approach, alongside, and from the opposite direction. Add a view up at the top floors.
4. **List the ten largest differences,** worst first, as a critic who knows the street would. Correct them, take new pictures and repeat. Do at least two rounds, and continue until no listed difference exceeds tolerance.
5. **Daylight check.** Dawn light hides errors. Judge shapes and colours once in neutral light, then again at dawn.
6. **Technical check:** `npm run build`, `node test/smoke.mjs`, a drive past in both directions, no flicker or gaps, and the frame rate before and after at the same spot. Hold 60 fps on High at 1280 × 720. If detail costs more, simplify what the driver cannot see.

### Measured replica verdict

Every line must pass. A single failure means the work is not finished.

- [ ] The feature sheet is complete, with a source and label on every row
- [ ] All counts match exactly
- [ ] Measured dimensions are within tolerance, with the measurements listed
- [ ] Every "recognisable" feature is present and correct from the road
- [ ] Wording, typeface and colours of signs match the reference
- [ ] Depth and shadows read correctly from oblique angles
- [ ] Nothing invented is presented as real
- [ ] No visible repetition, gaps, floating parts, flicker or blurred textures
- [ ] Neighbouring buildings and earlier hand-made work are unchanged, unless requested
- [ ] Build, driving, collision and frame-rate checks pass

## Step 7 | Report to the author

Keep it short and in plain language:

1. Side-by-side pictures: real, before, after.
2. What now matches, with the measured accuracy.
3. What is Inferred or Unknown, and which photo would settle each point.
4. How to see it in the game: the search term or address.

Then record, with a date, the sheet, the images and the test results. When the author corrects something, update the sheet first, then the model. If the correction would apply elsewhere, add it to this file.

**"Finished" is the author's word.** Until the author has looked, say "ready for you to check".

## If the standard cannot be met

Say so before building, name what is missing, and offer the choices: wait for specific photos, build the proven parts and leave the rest plain, or accept a labelled approximation. Never deliver an approximation as a replica.

---

## Appendix | Measuring from street photos

**Flattening a 360° photo.** Take the two ends of the wall from the map, in metres. `project()` in `tools/area.mjs` converts latitude and longitude (x east, z south). For each point on the wall, with `dx, dz` its offset from the camera and `Y` its height above the camera:

```
azimuth   = atan2(dx, -dz) - heading
elevation = atan2(Y, hypot(dx, dz))
column    = (azimuth / 2π + 0.5) × image width
row       = (0.5 - elevation / π) × image height
```

Heading comes from `Exif.GPSInfo.GPSImgDirection`, which is finer than the rounded `view:azimuth`. Use the `hd` image. This assumes a level camera: check that vertical lines come out vertical. Camera height is not given, so take zero from the foot of the wall.

**Finding true position and depth.** Locate the same feature in each flattened photo. Each sighting defines a line from that camera; the point where the lines best meet gives the position along the wall and the depth behind the map line. The distance by which they miss is the error. Correct heights by the same change in distance.

**Ordinary photos** need their field of view (`pers:interior_orientation`) and normal perspective geometry. [Unverified] on this project; lens distortion may need correcting.

**Tested on 2026-12-20** with one front about 10 m from the camera and four Panoramax 360° photos (12,288 × 6,144 pixels) spanning 10 m:

- Six of seven features met within 1 to 10 cm along and behind the wall. The seventh, a repeating balcony railing, missed by 19 cm. Repeating patterns are easy to mismatch, so use unique points.
- Heights agreed to within 8 to 20 cm between photos.
- The wall stood roughly 0.75 m behind the map line. A single photo would have made every width about 7% too small.
- [Inference] Other streets should give similar results where the same survey vehicle passed. Check the error each time.

**Current tools.** See `tools/measure.mjs` for wall fitting and overlays and `tools/block.mjs` for grouped surveys. Treat the reported residuals as evidence for that wall only.
