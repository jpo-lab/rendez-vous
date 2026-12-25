# Arc de Triomphe de l'Étoile: source sheet
Second pass, 23 December 2026. The first model had plain blocks for sculpture and its cornice 2.5 m too low.

| Feature | Value used | Status |
|---|---|---|
| Plan, arches | 44.82 x 22.21 m; great arch 29.19 x 14.62 m; side arches 18.68 x 8.44 m | Measured (Centre des monuments nationaux) |
| Main cornice | Top 38.7 m, reaches 25.0 m and 13.7 m from the centre | Measured (IGN laser) |
| Parapet, roof block | 47 m, 49.5 m. The 49.5 m is the block in the middle of the roof, not the walls | Measured (IGN laser) |
| Lower mouldings, friezes, panels, pedestals | 5.7, 20.3 to 22.6, 24.3 to 29.9, 33 to 35.4 m | Inferred from photographs, to about 0.5 m |
| Four groups | Champs-Élysées side: Le Départ (right), Le Triomphe (left). Grande-Armée side: La Résistance (right), La Paix (left) | Observed |
| Their outline and depth | Read by eye on photographs; depth 1.4 to 1.7 m at most | Inferred |
| Battle reliefs | Champs: Aboukir left, Marceau right. Grande-Armée: Alexandrie left, Arcole right. North: Austerlitz. South: Jemmappes | Champs, north and south Observed (groups visible at the edges of the photographs); west side by the titles of the photographs |
| Shields | 11 on the long sides, 4 and a window on the short ones | Observed |

**Method.** `tools/arc-relief.py` cuts the sculpture out of photographs, removes their colour and part of their light, and makes one picture sheet (`data/tex/arc_col.jpg`) and a depth map (`src/arc-relief.js`). The groups are real relief; the panels, friezes and winged figures are pictures held off the wall.

**Photographs, Wikimedia Commons, all public domain or CC0.** Le Départ des Volontaires (La Marseillaise) par Rude · Le triomphe de 1810, Jean-Pierre Cortot · Arc de Triomphe, la Résistance de 1814, Antoine Etex · Arc de Triomphe Etoile, Antoine Etex, la Paix de 1815 · Paris Arc de Triomphe Mort de Marceau, Bataille d'Aboukir, passage du pont d'Arcole, prise d'Alexandrie, Bataille d'Austerlitz, Bataille de Jemmappes, 06, 07B · Attic of the Arc de Triomphe, Northern and Eastern façade. For comparison only: 36126903926, 51017343461, 28292707026, 28248389151.

**Simplified.** The Grande-Armée side repeats the frieze, attic (with its battle names) and winged figures of one photographed long side; the short sides repeat those of one short side, with the great arch's winged figures made smaller. The south and west sides therefore carry wrong battle names on the shields. No names on the inner walls, no flame or tomb, no large flag (Unknown on the day of the drive). Coffers have no rosettes.

## Checks and driver's review
- **Laser:** width within 0.5 m at 30, 37 and 43 m; area within 2 per cent. No broken surfaces.
- **Driver's card:** recognition Pass · street-level identity Pass · depth and materials Pass · light and contact Pass · motion and play Pass by automated drives, Unverified by the author. **Measured verdict: incomplete** (Inferred rows above).
