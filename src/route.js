// Lelouch's route, in the order of the film (source: the Wikipedia article on "C'était un rendez-vous").
// Each waypoint is snapped to the nearest street whose name contains one of the tokens `t`
// (lower case, no accents, no hyphens); the legs in between follow the real street graph.
// `n` is the name shown to the player.
export const ROUTE = [
  // The film opens in the dark, on the covered carriageway of the périphérique, and leaves it by the Porte Dauphine slip road.
  // The first point is the white line where the clock starts (LINE in src/peripherique.js).
  { n: "Boulevard périphérique", t: ["boulevard peripherique"], lat: 48.8674070, lon: 2.2698617 },
  { n: "Porte Dauphine", t: ["avenue foch"], lat: 48.87170, lon: 2.27760 },
  { n: "Avenue Foch", t: ["avenue foch"], lat: 48.87285, lon: 2.28700 },
  { n: "Place Charles de Gaulle", t: ["place charles de gaulle"], lat: 48.87330, lon: 2.29420 },
  { n: "Place Charles de Gaulle", t: ["place charles de gaulle"], lat: 48.87325, lon: 2.29590 },
  { n: "Avenue des Champs-Élysées", t: ["avenue des champs elysees"], lat: 48.87100, lon: 2.30400 },
  { n: "Avenue des Champs-Élysées", t: ["avenue des champs elysees"], lat: 48.86800, lon: 2.31400 },
  { n: "Place de la Concorde", t: ["place de la concorde"], lat: 48.86560, lon: 2.32060 },
  { n: "Place de la Concorde", t: ["place de la concorde", "quai des tuileries"], lat: 48.86440, lon: 2.32240 },
  { n: "Quai des Tuileries", t: ["quai des tuileries"], lat: 48.8626386, lon: 2.3247178 },
  { n: "Guichets du Louvre", t: ["quai francois mitterrand", "quai des tuileries"], lat: 48.85985, lon: 2.33330 },
  { n: "Place du Carrousel", t: ["place du carrousel"], lat: 48.86160, lon: 2.33400 },
  { n: "Rue de Rohan", t: ["rue de rohan"], lat: 48.86330, lon: 2.33610 },
  { n: "Avenue de l'Opéra", t: ["avenue de l'opera"], lat: 48.86720, lon: 2.33410 },
  { n: "Place de l'Opéra", t: ["place de l'opera"], lat: 48.87060, lon: 2.33180 },
  { n: "Rue Halévy", t: ["rue halevy"], lat: 48.87170, lon: 2.33330 },
  { n: "Rue de la Chaussée-d'Antin", t: ["rue de la chaussee d'antin"], lat: 48.87450, lon: 2.33300 },
  { n: "Place d'Estienne-d'Orves", t: ["place d'estienne d'orves"], lat: 48.87630, lon: 2.33220 },
  { n: "Rue Blanche", t: ["rue blanche"], lat: 48.87900, lon: 2.33160 },
  { n: "Rue Pigalle", t: ["pigalle"], lat: 48.88000, lon: 2.33520 },
  { n: "Place Pigalle", t: ["place pigalle"], lat: 48.88210, lon: 2.33740 },
  { n: "Boulevard de Clichy", t: ["boulevard de clichy"], lat: 48.88330, lon: 2.33450 },
  { n: "Boulevard de Clichy", t: ["boulevard de clichy", "rue caulaincourt"], lat: 48.88420, lon: 2.32900 },
  // At Joseph de Maistre the graph clips the tips of two surveyed traffic islands.
  // Ease right through the junction, leaving the signal poles and street geometry intact.
  { n: "Rue Caulaincourt", t: ["rue caulaincourt"], lat: 48.8875072, lon: 2.3333747,
    offset: { lat: 48.886675, lon: 2.33267, east: 1.95, south: 1.55, radius: 22 } },
  { n: "Avenue Junot", t: ["avenue junot"], lat: 48.88830, lon: 2.33560 },
  { n: "Place Marcel-Aymé", t: ["place marcel ayme", "rue norvins", "avenue junot"], lat: 48.88760, lon: 2.33720 },
  { n: "Rue Norvins", t: ["rue norvins"], lat: 48.88690, lon: 2.33950 },
  { n: "Place du Tertre", t: ["rue norvins"], lat: 48.8867345, lon: 2.3406641 },
  // Paris renamed the approach to Rue Azaïs in 2007 (Bulletin municipal, 6 April, p. 709, art. 2).
  { n: "Rue du Mont Cenis", t: ["rue du mont cenis"], lat: 48.8866267, lon: 2.3411851 },
  { n: "Rue Azaïs", t: ["rue azais"], lat: 48.8861943, lon: 2.3413773 },
  { n: "Parvis du Sacré-Cœur", t: ["parvis du sacre coeur", "rue du cardinal guibert", "rue azais"], lat: 48.88625, lon: 2.34310 },
];

export const TARGET_SECONDS = 8 * 60 + 39;
// Where the run ends: a parking bay on the parvis of the Sacré-Cœur, on the basilica's axis, the car's nose to the
// south, towards the view over Paris (heading in degrees from north). [Unverified] exact spot in the film.
export const PARK = { lat: 48.88613, lon: 2.343082, deg: 180 };
