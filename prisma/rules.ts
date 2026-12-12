// Règles de classement par nom. Ordre = du plus précis au plus général : la première règle qui passe gagne.
// Tous les mots sont bornés (\b) : « four » ne doit pas attraper « fourche »,
// et « jet » ne doit pas attraper « JetBoots ».
export type Rule = { root: string; sub?: string; pattern: RegExp };

export const RULES: Rule[] = [
  // 1. Montres et bracelets : le cas le plus ambigu, on le traite en premier.
  {
    root: "Gadgets",
    sub: "Montres connectées",
    pattern: /\b(montres?|smartwatch|bracelets?\s+connect[ée]s?|bagues?\s+connect[ée]es?|trackers?|podom[èe]tres?)\b/i,
  },
  // 2. Accessoires connectés (petits objets nomades).
  { root: "Gadgets", sub: "Accessoires connectés", pattern: /\b(power\s?banks?|batteries? externes?|cartes? m[ée]moire)\b/i },

  // 3. Soins du corps : rasoirs et tondeuses ne sont pas du fitness.
  {
    root: "Gadgets",
    sub: "Soins & rasage",
    pattern: /\b(rasoirs?|tondeuses?|[ée]pilateurs?|brosses?\s+[àa]\s+dents)\b/i,
  },

  // 4. Appareils de mesure : un GPS reste un GPS, même s'il se fixe sur un vélo.
  { root: "Electronique", sub: "Compteurs & GPS", pattern: /\b(gps|compteurs?)\b/i },

  // 5. Home trainers : uniquement les termes propres au home trainer.
  //    Les marques (Tacx, Wahoo) font aussi des vélos : on ne les utilise pas seules.
  {
    root: "Training & Fitness",
    sub: "Hometrainers",
    pattern: /\b(home[\s-]?trainers?|rouleaux?\s+d'entra[îi]nement)\b/i,
  },
  // 6. Vélos, cardio et course.
  {
    root: "Training & Fitness",
    pattern: /\b(v[ée]los?|vtt|bikes?|tapis\s+de\s+course|rameurs?|elliptiques?|steppers?|cardio)\b/i,
  },
  // 7. Musculation, fitness et récupération.
  {
    root: "Training & Fitness",
    pattern: /\b(halt[èe]res?|kettlebells?|musculation|fitness|yoga|pilates|gym|abdos?|gainage|boxe|sacs?\s+de\s+frappe|masseurs?|pressoth[ée]rapie|compression|theragun|hypervolt|normatec)\b/i,
  },

  // 8. Cuisson : on exige un mot de cuisson pour éviter « chargeur à induction ».
  {
    root: "Electroménagers",
    sub: "Plaques de cuisson",
    pattern: /\b(domino|plaques?|tables?|feux?)\b[^,]{0,24}\b(induction|vitroc[ée]ramique|cuisson|gaz)\b/i,
  },
  // 9. Électroménagers : gros et petit appareil.
  {
    root: "Electroménagers",
    pattern:
      /\b(four|r[ée]frig[ée]rateurs?|frigo|cong[ée]lateurs?|lave-linge|s[èe]che-linge|lave-vaisselle|hottes?|cuisini[èe]res?|micro-ondes|friteuses?|mixeurs?|blenders?|bouilloires?|grille-pain|barbecues?|plancha|machines?\s+[àa]\s+caf[ée]|expresso|caves?\s+[àa]\s+vin|hachoirs?|centrifugeuses?|extracteurs?|presse-agrumes|airfryers?|multicuiseurs?|cuiseurs?|sorbeti[èe]res?|machines?\s+[àa]\s+pain|chauffe-eau|radiateurs?|climatiseurs?|ventilateurs?|aspirateurs?)\b/i,
  },

  // 10. Électronique : filet de sécurité, après tout le reste.
  {
    root: "Electronique",
    pattern:
      /\b(smartphones?|t[ée]l[ée]phones?|[ée]couteurs?|casques?|enceintes?|barres?\s+de\s+son|t[ée]l[ée]viseurs?|tv|ordinateurs?|pc\s+portables?|laptops?|claviers?|souris|[ée]crans?|moniteurs?|webcams?|imprimantes?|scanners?|drones?|appareils?\s+photo|objectifs?|cam[ée]ras?|gps|compteurs?|tablettes?|chargeurs?|c[âa]bles?|adaptateurs?|ssd|cl[ée]s?\s+usb|routeurs?|consoles?|radio|r[ée]veils?|domotique|trottinettes?)\b/i,
  },
];
