const euros = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });

export function formaterCentimes(centimes: number | null | undefined): string {
  return centimes == null ? "" : euros.format(centimes / 100);
}

/** « 26,90 » ou « 26.90 € » → 2690 ; null si illisible. */
export function lireEuros(saisie: string): number | null {
  const propre = saisie.replace(/€|\s/g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(propre)) return null;
  return Math.round(Number(propre) * 100);
}

const dateCourte = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Paris" });

export function formaterDate(d: string | Date | null | undefined): string {
  return d ? dateCourte.format(new Date(d)) : "";
}
