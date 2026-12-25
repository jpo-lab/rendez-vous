// Fronts along the route: which walls (key: ten times the middle of the wall in game metres; value: its building), and the records by stretch.
import walls from "./route.json";
import west from "./west.json";
import opera from "./opera.json";
import chaussee from "./chaussee.json";
import pigalle from "./pigalle.json";
import clichy from "./clichy.json";
import caulaincourt from "./caulaincourt.json";
import butte from "./butte.json";
import heights from "./heights.json";
import lower from "./lower.json"; // tools/heights.mjs
import north1 from "./north-opera.json"; // the three stretches of the night of 24 December 2026: walls beside the route line too
import north2 from "./north-clichy.json";
import north3 from "./north-butte.json";
import south from "./south.json";
import foch from "./foch.json"; // set back from the route or off it: node tools/fronts.mjs from
import royale from "./royale.json";
import east from "./louvre-east.json";
import champs from "./champs-side.json"; // side streets of the Champs-Élysées
import roch from "./saint-roch.json"; // Rue Saint-Roch and Rue de la Sourdière, with the two hand-made houses
import fleurus from "./fleurus.json"; // Rue de Fleurus round bread&roses, and two heights the map has wrong there (read off the photos)
const HERE = { 52295: { at: [1560.8, 3211.8], eaves: 16.5, roof: 16.8, was: 24.4, by: "photo" }, 53022: { at: [1541.7, 3224.1], eaves: 17.8, roof: 18, was: 21.5, by: "photo" } };
export const ROUTE_WALLS = walls, HEIGHTS = { ...heights, ...HERE }, LOWER = lower;
export const RECORDS = Object.assign({}, west, opera, chaussee, pigalle, clichy, caulaincourt, butte, north1, north2, north3, south, foch, royale, east, champs, fleurus, roch);
