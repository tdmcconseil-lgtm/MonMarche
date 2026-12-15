import Link from "next/link";
import { notFound } from "next/navigation";
import { creerClientServeur } from "@/lib/supabase/server";
import { formaterDate } from "@/lib/format";
import { formaterSiret } from "@/lib/siret";
import type { ProduitResume, VendeurMarche } from "@/lib/types";
import { changerEtatVendeur, refuserPresence, rouvrirPresence, validerPresence } from "../actions";

const ETATS: Record<string, { libelle: string; classe: string }> = {
  a_verifier: { libelle: "À vérifier", classe: "bg-orange-clair text-[#7a341a]" },
  valide: { libelle: "Validé", classe: "bg-vert-clair text-vert" },
  refuse: { libelle: "Refusé", classe: "bg-[#f7d9d0] text-[#8a2a12]" },
};
const METHODES: Record<string, string> = { vu_au_marche: "Vu au marché", placier: "Confirmé par le placier", appel: "Appel au vendeur" };

export default async function FicheVendeur({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await creerClientServeur();
  const { data: v } = await supabase
    .from("vendeurs")
    .select("*, profiles(email, telephone), vendeur_marches(*, marches(id, nom, commune, jours_texte, gestionnaire)), produits(id, nom, visible, allergenes, sans_allergene, type, supprime_le)")
    .eq("id", id)
    .single();
  if (!v) notFound();

  const produits = (v.produits as ProduitResume[]).filter((p) => !p.supprime_le);
  const sansAllergenes = produits.filter((p) => p.type === "produit" && !p.sans_allergene && p.allergenes.length === 0);

  return (
    <div className="flex max-w-4xl flex-col gap-5">
      <Link href="/admin/vendeurs" className="text-sm font-semibold text-vert">‹ Vendeurs</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{v.nom_stand}</h1>
        {v.etat === "suspendu" && <span className="pastille bg-[#f7d9d0] text-[#8a2a12]">Suspendu : {v.motif_suspension}</span>}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="carte text-sm">
          <p className="text-xs font-bold text-gris">IDENTITÉ</p>
          <p>{v.responsable} · {v.profiles?.telephone ?? "téléphone non renseigné"}</p>
          <p className="text-gris">{v.profiles?.email} · inscrit le {formaterDate(v.cree_le)}</p>
          <p className="text-gris">Vend : {v.activite ?? "non précisé"}</p>
        </div>
        <div className="carte text-sm">
          <p className="text-xs font-bold text-gris">SIRET {formaterSiret(v.siret)}</p>
          <p>
            {v.siret_etat === "A" ? "Actif à l'INSEE" : v.siret_etat === "F" ? "Fermé à l'INSEE" : "Pas encore contrôlé à l'INSEE"}
          </p>
          {v.siret_verifie_le && <p className="text-gris">Contrôlé le {formaterDate(v.siret_verifie_le)}</p>}
        </div>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">Présence réelle, marché par marché</h2>
        {(v.vendeur_marches as VendeurMarche[]).map((vm) => (
          <div key={vm.marche_id} className="carte flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-semibold">{vm.marches.nom}</p>
                <p className="text-sm text-gris">
                  {vm.marches.commune} · {vm.marches.jours_texte} · gestionnaire : {vm.marches.gestionnaire ?? "inconnu"}
                </p>
              </div>
              <span className={`pastille ${ETATS[vm.etat].classe}`}>{ETATS[vm.etat].libelle}</span>
            </div>
            {vm.etat === "a_verifier" ? (
              <div className="flex flex-wrap gap-3">
                <form action={validerPresence} className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="vendeurId" value={v.id} />
                  <input type="hidden" name="marcheId" value={vm.marche_id} />
                  <label className="text-sm">
                    <span className="etiquette">Vérifié comment ?</span>
                    <select name="methode" required className="champ w-56" defaultValue="">
                      <option value="" disabled>Choisir</option>
                      {Object.entries(METHODES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                    </select>
                  </label>
                  <button className="btn">Valider ce marché</button>
                </form>
                <form action={refuserPresence} className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="vendeurId" value={v.id} />
                  <input type="hidden" name="marcheId" value={vm.marche_id} />
                  <label className="text-sm">
                    <span className="etiquette">Motif du refus (vu par le vendeur)</span>
                    <input name="motif" required className="champ w-72" defaultValue="Présence sur ce marché non confirmée par le placier." />
                  </label>
                  <button className="btn-danger">Refuser</button>
                </form>
              </div>
            ) : (
              <form action={rouvrirPresence} className="flex items-center gap-3 text-sm text-gris">
                <input type="hidden" name="vendeurId" value={v.id} />
                <input type="hidden" name="marcheId" value={vm.marche_id} />
                <span>
                  {vm.etat === "valide" ? METHODES[vm.methode ?? ""] : `Motif : ${vm.motif_refus}`} · le {formaterDate(vm.decide_le)}
                </span>
                <button className="font-semibold text-vert underline">Revenir sur la décision</button>
              </form>
            )}
          </div>
        ))}
      </section>

      <section className="carte text-sm">
        <p className="text-xs font-bold text-gris">CATALOGUE</p>
        <p>{produits.length} produit(s), {produits.filter((p) => p.visible).length} affiché(s)</p>
        {sansAllergenes.length > 0 && (
          <p className="text-[#7a341a]">Allergènes non renseignés : {sansAllergenes.map((p) => p.nom).join(", ")}</p>
        )}
      </section>

      <form action={changerEtatVendeur} className="carte flex flex-wrap items-end gap-3">
        <input type="hidden" name="vendeurId" value={v.id} />
        {v.etat === "actif" ? (
          <>
            <input type="hidden" name="suspendre" value="oui" />
            <label className="text-sm">
              <span className="etiquette">Motif de suspension (envoyé au vendeur)</span>
              <input name="motif" required className="champ w-80" />
            </label>
            <button className="btn-danger">Suspendre le compte</button>
          </>
        ) : (
          <>
            <input type="hidden" name="suspendre" value="non" />
            <button className="btn-secondaire">Réactiver le compte</button>
          </>
        )}
      </form>
      <p className="text-sm text-gris">« Voir son espace (en tant que) » arrive avec les écrans vendeur, une fois la maquette validée.</p>
    </div>
  );
}
