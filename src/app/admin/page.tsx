import { creerClientServeur } from "@/lib/supabase/server";

type Requete = ReturnType<ReturnType<Awaited<ReturnType<typeof creerClientServeur>>["from"]>["select"]>;

async function compter(table: string, filtre?: (q: Requete) => Requete) {
  const supabase = await creerClientServeur();
  let q = supabase.from(table).select("*", { count: "exact", head: true });
  if (filtre) q = filtre(q);
  const { count } = await q;
  return count ?? 0;
}

export default async function Pilote() {
  const aujourdhui = new Date().toISOString().slice(0, 10);
  const [vendeurs, aVerifier, valides, demandes, produits, jours] = await Promise.all([
    compter("vendeurs"),
    compter("vendeur_marches", (q) => q.eq("etat", "a_verifier")),
    compter("vendeur_marches", (q) => q.eq("etat", "valide")),
    compter("demandes_marche", (q) => q.eq("etat", "a_traiter")),
    compter("produits", (q) => q.is("supprime_le", null).eq("visible", true)),
    compter("jours_marche", (q) => q.eq("etat", "ouvert").gte("date", aujourdhui)),
  ]);
  const jalon1 = valides > 0 && produits > 0 && jours > 0;
  const chiffres = [
    { libelle: "Vendeurs inscrits", valeur: vendeurs },
    { libelle: "Présences à vérifier", valeur: aVerifier },
    { libelle: "Stands validés", valeur: valides },
    { libelle: "Demandes de marché à traiter", valeur: demandes },
    { libelle: "Produits affichés", valeur: produits },
    { libelle: "Jours ouverts à venir", valeur: jours },
  ];
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">Pilote</h1>
      <div className={`carte ${jalon1 ? "border-vert" : ""}`}>
        <p className="text-xs font-bold text-gris">JALON 1 · {jalon1 ? "ATTEINT" : "EN COURS"}</p>
        <p className="font-semibold">Un vendeur crée son catalogue et ouvre un jour de marché</p>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {chiffres.map((c) => (
          <div key={c.libelle} className="carte">
            <p className="text-sm text-gris">{c.libelle}</p>
            <p className="font-titre text-3xl font-bold">{c.valeur}</p>
          </div>
        ))}
      </div>
      <p className="text-sm text-gris">Commandes, taux de retrait et SMS arrivent avec l&apos;étape 2.</p>
    </div>
  );
}
