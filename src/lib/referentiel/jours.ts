// Lecture des jours de tenue écrits dans le référentiel (« mar, ven, dim », « dim (+ jeu ?) »…).
// Jours ISO : 1 = lundi … 7 = dimanche.

export const JOURS_COURTS = ["lun", "mar", "mer", "jeu", "ven", "sam", "dim"] as const;
export const JOURS_LONGS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"] as const;

export type JoursLus = {
  /** Jours sûrs, triés, sans doublon. */
  jours: number[];
  /** Vrai si le texte mentionne un jour incertain (entre parenthèses, « ? ») ou n'est pas lisible. */
  incertains: boolean;
};

function extraire(texte: string): number[] {
  const trouves = new Set<number>();
  for (const mot of texte.toLowerCase().split(/[^a-zà-ÿ]+/)) {
    const i = JOURS_COURTS.findIndex((j) => mot === j || mot === JOURS_LONGS[JOURS_COURTS.indexOf(j)]);
    if (i >= 0) trouves.add(i + 1);
  }
  return [...trouves].sort((a, b) => a - b);
}

export function lireJours(texte: string | null | undefined): JoursLus {
  const brut = (texte ?? "").trim();
  if (!brut || brut === "?") return { jours: [], incertains: true };
  const ouverture = brut.indexOf("(");
  const sur = ouverture >= 0 ? brut.slice(0, ouverture) : brut;
  const jours = extraire(sur.replace(/\?/g, ""));
  const incertains = ouverture >= 0 || sur.includes("?") || jours.length === 0;
  return { jours, incertains };
}

/** « mardi, vendredi et dimanche » */
export function joursEnClair(jours: number[]): string {
  const noms = jours.map((j) => JOURS_LONGS[j - 1]);
  if (noms.length <= 1) return noms.join("");
  return `${noms.slice(0, -1).join(", ")} et ${noms[noms.length - 1]}`;
}

/** Prochaines dates de tenue d'un marché, à partir du lendemain de `depuis`, sur `nbJours` jours. */
export function prochainesDates(jours: number[], depuis: Date, nbJours = 14): Date[] {
  const res: Date[] = [];
  for (let k = 1; k <= nbJours; k++) {
    const d = new Date(depuis.getFullYear(), depuis.getMonth(), depuis.getDate() + k);
    const iso = d.getDay() === 0 ? 7 : d.getDay();
    if (jours.includes(iso)) res.push(d);
  }
  return res;
}
