import { creerClientServeur } from "@/lib/supabase/server";
import { formaterDate } from "@/lib/format";
import type { LigneDemande } from "@/lib/types";
import { lireJours } from "@/lib/referentiel/jours";
import { accepterDemande, refuserDemande } from "../marches/actions";
import { ChampsMarche } from "../marches/formulaire-marche";

const ETATS: Record<string, string> = { a_traiter: "À traiter", ajoute: "Ajouté au référentiel", refuse: "Refusé" };

export default async function Demandes() {
  const supabase = await creerClientServeur();
  const { data: demandes } = await supabase
    .from("demandes_marche")
    .select("*, vendeurs(nom_stand)")
    .order("cree_le", { ascending: false });

  return (
    <div className="flex max-w-4xl flex-col gap-5">
      <h1 className="text-2xl font-bold">Demandes de marchés</h1>
      <p className="text-sm text-gris">Envoyées depuis « Mon marché n&apos;est pas dans la liste ». Vérifiez qu&apos;il n&apos;existe pas déjà sous un autre nom.</p>
      {!demandes?.length && <p className="carte text-gris">Aucune demande.</p>}
      {(demandes as LigneDemande[] | null)?.map((d) => (
        <div key={d.id} className="carte flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-semibold">{d.lieu}, {d.commune}</p>
              <p className="text-sm text-gris">{d.jours_horaires} · demandé par {d.vendeurs?.nom_stand} le {formaterDate(d.cree_le)}</p>
            </div>
            <span className="pastille bg-sable text-gris">{ETATS[d.etat]}</span>
          </div>
          {d.etat === "a_traiter" && (
            <>
              <details>
                <summary className="cursor-pointer text-sm font-semibold text-vert">Créer la fiche et rattacher le vendeur</summary>
                <form action={accepterDemande} className="mt-3 flex flex-col gap-3">
                  <input type="hidden" name="demandeId" value={d.id} />
                  <ChampsMarche
                    fiche={{
                      commune: d.commune,
                      nom: d.lieu,
                      jours_texte: d.jours_horaires,
                      jours: lireJours(d.jours_horaires).jours,
                      fiabilite: "B",
                      sources: `Demande de ${d.vendeurs?.nom_stand}`,
                    }}
                  />
                  <button className="btn self-start">Ajouter au référentiel</button>
                </form>
              </details>
              <form action={refuserDemande} className="flex flex-wrap items-end gap-2">
                <input type="hidden" name="demandeId" value={d.id} />
                <label className="text-sm">
                  <span className="etiquette">Réponse au vendeur</span>
                  <input name="reponse" required className="champ w-96" placeholder="Ce marché existe déjà : Marché Debussy." />
                </label>
                <button className="btn-danger">Refuser</button>
              </form>
            </>
          )}
          {d.reponse && <p className="text-sm text-gris">Réponse : {d.reponse}</p>}
        </div>
      ))}
    </div>
  );
}
