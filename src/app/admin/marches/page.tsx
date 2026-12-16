import Link from "next/link";
import { creerClientServeur } from "@/lib/supabase/server";
import type { LigneMarche } from "@/lib/types";

const PAR_PAGE = 50;
const COULEURS: Record<string, string> = { A: "bg-vert-clair text-vert", B: "bg-sable text-gris", C: "bg-orange-clair text-[#7a341a]" };

export default async function Referentiel({ searchParams }: { searchParams: Promise<{ q?: string; fiabilite?: string; page?: string }> }) {
  const { q = "", fiabilite = "", page = "1" } = await searchParams;
  const numero = Math.max(1, Number(page) || 1);
  const supabase = await creerClientServeur();
  let requete = supabase
    .from("marches")
    .select("id, commune, code_postal, nom, jours_texte, jours_incertains, gestionnaire, fiabilite, propose_aux_vendeurs, vendeur_marches(etat)", { count: "exact" })
    .order("commune")
    .order("nom")
    .range((numero - 1) * PAR_PAGE, numero * PAR_PAGE - 1);
  const recherche = q.trim().replace(/[%,()]/g, " ");
  if (recherche) requete = requete.or(`commune.ilike.%${recherche}%,nom.ilike.%${recherche}%,code_postal.ilike.${recherche}%`);
  if (["A", "B", "C"].includes(fiabilite)) requete = requete.eq("fiabilite", fiabilite);
  const { data: marches, count } = await requete;
  const total = count ?? 0;
  const lien = (p: Record<string, string>) => `/admin/marches?${new URLSearchParams({ q, fiabilite, ...p })}`;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Référentiel des marchés</h1>
        <Link href="/admin/marches/nouveau" className="btn">+ Nouvelle fiche</Link>
      </div>
      <form className="flex flex-wrap items-end gap-2">
        <label className="text-sm">
          <span className="etiquette">Commune, code postal ou marché</span>
          <input name="q" defaultValue={q} className="champ w-72" />
        </label>
        <label className="text-sm">
          <span className="etiquette">Fiabilité</span>
          <select name="fiabilite" defaultValue={fiabilite} className="champ w-40">
            <option value="">Toutes</option>
            <option value="A">A</option>
            <option value="B">B</option>
            <option value="C">C : à vérifier</option>
          </select>
        </label>
        <button className="btn-secondaire">Rechercher</button>
      </form>
      <p className="text-sm text-gris">{total} marché(s)</p>
      <div className="overflow-x-auto rounded-xl border border-bord">
        <table className="w-full text-sm">
          <thead className="bg-[#f6f0e6] text-left text-xs text-gris">
            <tr>
              <th className="p-2">Commune</th>
              <th className="p-2">Marché</th>
              <th className="p-2">Jours</th>
              <th className="p-2">Gestionnaire</th>
              <th className="p-2">Fiabilité</th>
              <th className="p-2">Proposé</th>
              <th className="p-2">Stands validés</th>
            </tr>
          </thead>
          <tbody>
            {(marches as LigneMarche[] | null)?.map((m) => (
              <tr key={m.id} className="border-t border-bord">
                <td className="p-2">{m.commune} <span className="text-gris">{m.code_postal}</span></td>
                <td className="p-2"><Link href={`/admin/marches/${m.id}`} className="font-semibold text-vert underline">{m.nom}</Link></td>
                <td className="p-2">{m.jours_texte}{m.jours_incertains && <span className="text-[#7a341a]"> · à confirmer</span>}</td>
                <td className="p-2">{m.gestionnaire}</td>
                <td className="p-2"><span className={`pastille ${COULEURS[m.fiabilite]}`}>{m.fiabilite}</span></td>
                <td className="p-2">{m.propose_aux_vendeurs ? "Oui" : "Masqué"}</td>
                <td className="p-2">{m.vendeur_marches.filter((vm) => vm.etat === "valide").length}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex gap-3 text-sm">
        {numero > 1 && <Link href={lien({ page: String(numero - 1) })} className="text-vert underline">‹ Précédents</Link>}
        {numero * PAR_PAGE < total && <Link href={lien({ page: String(numero + 1) })} className="text-vert underline">Suivants ›</Link>}
      </div>
    </div>
  );
}
