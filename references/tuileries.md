# Carrousel garden and Jardin des Tuileries: feature sheet

Started 2026-12-22. Axes: **s** runs from the Grand Bassin towards Place de la Concorde, **t** towards the Seine, metres. Map ground heights are metres above sea level.
Photos are for looking only, in `data/raw/references/tuileries/photos/` (outside Git). None is used in the game.

## Sources
- Plan: OpenStreetMap extract of 2026-12-22 (lawns, beds, hedges, walls, pools, statues by name, gates). ODbL, credited in the game.
- Aerial photo: IGN BD ORTHO, 2400 px tiles. Checked against the plan: lawns, hedges and pools agree within about 1 m. [Observed by overlay]
- Heights: IGN LiDAR HD, 0.5 m grid, already on disk. It gives the height and outline of every tree, hedge and roof. [Measured]
- Photos (Wikimedia Commons, file names in the list below).

| Key | Commons file | Shows |
|---|---|---|
| arc1 | 20190928-Arc de triomphe du Carrousel - Face coté Louvre | Arch, east face and flank |
| jt29, jt36, jt110 | Jardin des Tuileries, Musée du Louvre et Arc de Triomphe du Carrousel 29, 36, 110 | Arch front, vault, soldiers |
| marsan, marsP, marsS, ailem | Façade Ouest du Pavillon de Marsan; Marsan Printemps; South facade of the Pavillon de Marsan 1346; Cour du Carrousel Aile de Marsan 02ba | Pavillon and Aile de Marsan |
| flore, sep3, lions | Pavillon de Flore from Tuileries 6 August 2016; Jardin des Tuileries 3, September 2013; Les Tuileries et la Porte aux Lions | Flore side |
| view, aut, g26 | Jardin des Tuileries View; Jardin des Tuileries 6 October 2010; Jardin des Tuileries (26) | Lawns, beds, clipped chestnut walks |
| conc, west, pond | Blick über den Jardin; Western interior view; pond between Orangerie and Jeu de Paume | Octagonal basin, terraces, ramps, rose beds |
| gatew, conc12 | Tuileries Garden west gate section; Place de la Concorde 14 September 2012 | Concorde gate and winged horse |
| orang, jeu | Musée de l'Orangerie 28 May 2017; Jeu de Paume 25 May 2017 | The two museums |

## What is there
| Item | Facts | Evidence |
|---|---|---|
| Arc du Carrousel | centre s -294, t 1; attic top about 14 to 15 m, group on top to about 18 m; three arches, four pink marble columns with dark capitals on each face, a soldier over each column, bronze team of four with two gilded Victories | Measured height; Observed form; opening widths Inferred from photo jt29 |
| Pavillon de Marsan / de Flore | about 27 x 31 m and 27 x 28 m; eaves about 29 m, roof crest 46 to 47 m, chimneys 48 to 49 m | Measured; eaves Inferred from photo proportions |
| Their wings | eaves about 25 m, ridge 32 m. The river side is bent: its front runs from t 133.7 at s -187 to t 123.8 at s -281 | Measured |
| Session block (river side) | front t 111 to 104, s -281 to -344; eaves about 28 m | Measured |
| Yew hedges | twelve rays from the arch, 1 to 2.2 m high | Measured |
| Two square mazes | s -295, t -65 and +65; outer and inner square of clipped trees 6 to 7 m | Measured |
| Terrace step | ground falls from 35.0 to 33.2 m between s -131 and s -116 | Measured |
| Grand Bassin | centre 0, 0; 40 m across; two small round pools at s -72 | Measured |
| Clipped walks | chestnuts cut into flat green walls, 7 to 9 m high, along every path | Measured; Observed |
| Octagonal basin | centre s 417, 63 m across; tall central jet | Measured; Observed (pond) |
| Terraces | 3 to 4 m above the garden; horseshoe ramps at s 460 to 535 | Measured |
| Concorde gate | s 557; stone pedestals at t 14 and t -17 with winged horses; dark green railings with gilded rings and spikes | Measured position; Observed form; gate width Unknown |

## Left out on purpose
Event tents, the summer fair, the Olympic cauldron and the scaffolding round the arch appear in the aerial photo or the laser survey. They are temporary, so they are not modelled.

## Result, 2026-12-22
Driver's view: ready for the author to check. Measured replica: incomplete.

| Part | Built from | Still Inferred or simplified |
|---|---|---|
| Arch | IGN 3D parts: 17.8 x 6.6 m, main passage 4.0 m, side passages 2.5 m, cross passages; heights fitted between IGN and LiDAR | Relief subjects, inscription drawn as lines, soldiers all of one pattern |
| Pavillons de Marsan and de Flore | Outline IGN; roof, crest and five chimneys each from LiDAR | Storey heights, window sizes, rear faces repeat the visible ones |
| Marsan and Flore wings | Outline IGN; Flore roof LiDAR | Bay count (19 and 18) and niches spaced evenly, not counted |
| Porte des Lions | Photo lions | Position in the wing |
| Block beside it with the clock turret | Outline IGN; photo lions | Bay count, heights |
| Trees | Height and outline of every crown from LiDAR | Trunk positions, species, leaf colour |
| Lawns, beds, hedges, walls, pools | OpenStreetMap; hedge heights LiDAR | Flower species. Four lawns missing from the map were added from the aerial photo |
| Statues | Name and place OpenStreetMap | Figures are generic, not portraits of the real works |
| Winged horses | Photos gatew and conc12 | North horse mirrors the south one |
| Orangerie, Jeu de Paume | Outline IGN; heights LiDAR; photos orang, jeu | Bay counts. The river front of the Orangerie is taken as the glazed one |
