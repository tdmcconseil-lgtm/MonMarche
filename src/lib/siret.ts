// Contrôle de forme d'un SIRET (14 chiffres, clé de Luhn).
// La vérification d'existence et d'activité se fait ensuite auprès de l'API Sirene de l'INSEE.

export function normaliserSiret(saisie: string): string {
  return saisie.replace(/[\s.\-]/g, "");
}

export function siretValide(saisie: string): boolean {
  const s = normaliserSiret(saisie);
  if (!/^\d{14}$/.test(s)) return false;
  // Exception connue : les établissements de La Poste (SIREN 356 000 000) suivent une autre règle.
  if (s.startsWith("356000000")) {
    return s.split("").reduce((t, c) => t + Number(c), 0) % 5 === 0;
  }
  let somme = 0;
  for (let i = 0; i < 14; i++) {
    let n = Number(s[i]);
    if (i % 2 === 0) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    somme += n;
  }
  return somme % 10 === 0;
}

/** « 812 345 678 00021 » */
export function formaterSiret(saisie: string): string {
  const s = normaliserSiret(saisie);
  return s.length === 14 ? `${s.slice(0, 3)} ${s.slice(3, 6)} ${s.slice(6, 9)} ${s.slice(9)}` : saisie;
}
