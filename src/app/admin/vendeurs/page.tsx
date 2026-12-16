import Link from "next/link";
import { creerClientServeur } from "@/lib/supabase/server";
import { formaterDate } from "@/lib/format";
import { formaterSiret } from "@/lib/siret";
import type { LigneVendeur } from "@/lib/types";

const ETATS: Record<string, string> = { a_verifier: "à vérifier", valide: "validé", refuse: "refusé" };

export default async function Vendeurs() {
  const supabase = await creerClientServeur();
  const { data: vendeurs } = await supabase
    .from("vendeurs")
    .select("id, nom_stand, responsable, siret, siret_etat, etat, cree_le, vendeur_marches(etat, marches(nom, commune)), produits(count)")
    .order("cree_le", { ascending: false });

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-bold">Vendeurs</h1>
      {!vendeurs?.length && <p className="carte text-gris">Aucune inscription pour l&apos;instant.</p>}
      <div className="flex flex-col gap-3">
        {(vendeurs as LigneVendeur[] | null)?.map((v) => {
          const aVerifier = v.vendeur_marches.filter((m) => m.etat === "a_verifier").length;
          return (
            <Link key={v.id} href={`/admin/vendeurs/${v.id}`} className="carte flex flex-wrap items-center justify-between gap-3 hover:border-vert">
              <div>
                <p className="font-semibold">{v.nom_stand}</p>
                <p className="text-sm text-gris">
                  {v.responsable} · SIRET {formaterSiret(v.siret)} · inscrit le {formaterDate(v.cree_le)}
                </p>
                <p className="text-sm text-gris">
                  {v.vendeur_marches.map((m) => `${m.marches.nom} (${ETATS[m.etat]})`).join(", ") || "Aucun marché"}
                  {" · "}
                  {v.produits[0]?.count ?? 0} produit(s)
                </p>
              </div>
              {v.etat === "suspendu" ? (
                <span className="pastille bg-[#f7d9d0] text-[#8a2a12]">Suspendu</span>
              ) : aVerifier ? (
                <span className="pastille bg-orange-clair text-[#7a341a]">{aVerifier} à vérifier</span>
              ) : (
                <span className="pastille bg-vert-clair text-vert">À jour</span>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
