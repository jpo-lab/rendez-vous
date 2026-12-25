// Kiosks, terraces and small additions within 70 m of the route to which the map gives the height of the building behind them (10 to 30 m).
// Heights from the IGN laser survey (median); 0 = the laser finds nothing there. Entries: first corner x, z, number of corners, height.
const LOW = [
  [-2684.4, 612.3, 4, 4.8],
  [-2348.8, 511.4, 6, 3.6],
  [-805.0, 434.6, 4, 0],
  [-709.2, 399.5, 4, 3.2],
  [-868.9, 284.9, 4, 7.4],
  [-706.8, 340.8, 8, 11], // brick house behind the mansion at Rue Balzac
  [-846.4, 333.5, 4, 0], // terrace of a cafe before 142 Champs-Elysees: open in May 2025, gone in the photos of July 2025 (Panoramax 8ab57136)
  [-414.0, 609.5, 4, 4.0],
  [-220.6, 687.0, 10, 3.7],
  [-260.9, 728.6, 4, 6.8],
  [-259.1, 714.1, 4, 5.2],
  [1846.7, 1103.1, 6, 5.2],
  [1742.5, 1132.3, 4, 3.4],
  [1686.3, 903.0, 4, 2.6],
  [1659.9, 878.3, 4, 2.5],
  [1687.4, 629.1, 4, 6.9],
  [1717.7, 742.8, 6, 2.5],
  [1736.6, 699.5, 4, 0],
  [1696.7, 234.1, 9, 6.4],
  [1622.5, 198.1, 4, 6.8],
  [1681.7, 41.8, 4, 6.0],
  [815.5, 1167.7, 4, 0],
  [1595.8, 594.2, 8, 0],
  [1583.8, 71.7, 4, 3.4],
  [1561.3, -10.7, 9, 4.0],
  [1647.3, -834.0, 9, 0], // the ground floor of 3 Place Blanche, drawn with its house (src/clichy-blocks.js, REDRAW)
  [1668.1, -887.7, 5, 0], // crepe stand at the foot of 1 Rue Lepic: src/clichy-blanche.js
  [1681.8, -853.4, 4, 0], // news stand of Place Blanche: src/clichy-blanche.js
  [1617.6, -861.2, 10, 0], // the awnings of the corner cafe of Rue de Bruxelles: in its wall record
  [1672.8, -1180.1, 8, 7.7],
  [1764.3, -1328.1, 4, 2.5],
  [1786.8, -1364.0, 4, 2.5],
  [1781.9, -1351.2, 4, 6.2],
  [1731.1, -881.5, 9, 3.6],
  [1720.7, -887.7, 4, 2.5],
  [1721.9, -1240.5, 7, 2.5],
  [1822.6, -441.5, 4, 2.5],
  [1789.9, -397.1, 5, 5.3],
  [1803.7, -390.5, 4, 2.5],
  [1852.5, -544.1, 5, 6.0],
  [1834.0, -553.9, 4, 4.3],
  [1560.2, -237.2, 4, 6.5],
  [1528.2, -1031.2, 5, 4.0],
  [1463.4, -960.2, 6, 0], // glazed terrace of the Cafe de Luna: awning and glass are in the record of its house
  [1507.4, -964.0, 4, 3.6],
  [2107.6, -1241.3, 4, 5.6],
  [2287.2, -1109.0, 6, 2.5],
  [2251.5, -1102.9, 6, 2.5],
  [2280.6, -1243.9, 5, 2.5],
  [2341.7, -1224.8, 4, 2.6],
  [2250.9, -1234.6, 4, 2.5],
  [2028.4, -1471.6, 4, 5.1],
  [1868.0, -1527.0, 4, 0],
  [1982.4, -1269.0, 5, 6.1],
  [2103.5, -709.8, 4, 0], // the same in front of 8 Boulevard de Clichy
  [2065.1, -718.4, 4, 0], // a strip 1 m deep in front of 16 Boulevard de Clichy: photos show only the house itself, on the line of its neighbours
  [-638.9, 485.9, 9, 3.2], // beside Avenue George V: the laser meets the tree above it, height inferred
];
// Parts of a house cut out of its map outline by src/clichy-blocks.js, each with its own height: first corner (partKey), or first corner and number of corners (ringKey) -> height.
export const PARTS = new Map(), partKey = (p) => p[0].toFixed(2) + "," + p[1].toFixed(2), ringKey = (o) => partKey(o[0]) + "," + o.length;
export const lowBlock = (o) => PARTS.get(ringKey(o)) ?? PARTS.get(partKey(o[0])) ?? LOW.find((l) => l[2] === o.length && Math.abs(l[0] - o[0][0]) < 0.12 && Math.abs(l[1] - o[0][1]) < 0.12)?.[3];
