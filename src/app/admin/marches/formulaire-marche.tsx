import { JOURS_LONGS } from "@/lib/referentiel/jours";

export type FicheMarche = {
  id?: string;
  commune?: string | null;
  code_postal?: string | null;
  nom?: string | null;
  adresse?: string | null;
  jours?: number[];
  jours_texte?: string | null;
  jours_incertains?: boolean;
  horaires?: string | null;
  gestionnaire?: string | null;
  sources?: string | null;
  fiabilite?: "A" | "B" | "C";
  remarques?: string | null;
  propose_aux_vendeurs?: boolean;
};

/** Champs d'une fiche marché, réutilisés pour la création, la correction et les demandes des vendeurs. */
export function ChampsMarche({ fiche = {} }: { fiche?: FicheMarche }) {
  const champ = (nom: keyof FicheMarche, libelle: string, requis = false) => (
    <label className="text-sm">
      <span className="etiquette">{libelle}</span>
      <input name={nom} required={requis} defaultValue={(fiche[nom] as string | null | undefined) ?? ""} className="champ" />
    </label>
  );
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {fiche.id && <input type="hidden" name="id" value={fiche.id} />}
      {champ("commune", "Commune", true)}
      {champ("code_postal", "Code postal", true)}
      {champ("nom", "Nom du marché", true)}
      {champ("adresse", "Adresse ou lieu")}
      <fieldset className="text-sm md:col-span-2">
        <legend className="etiquette">Jours de tenue (servent aux ouvertures des vendeurs)</legend>
        <div className="flex flex-wrap gap-3">
          {JOURS_LONGS.map((j, i) => (
            <label key={j} className="flex items-center gap-1">
              <input type="checkbox" name="jours" value={i + 1} defaultChecked={fiche.jours?.includes(i + 1)} className="size-5 accent-vert" />
              {j}
            </label>
          ))}
          <label className="flex items-center gap-1">
            <input type="checkbox" name="jours_incertains" defaultChecked={fiche.jours_incertains} className="size-5 accent-vert" />
            jours à confirmer
          </label>
        </div>
      </fieldset>
      {champ("jours_texte", "Jours (texte d'origine)")}
      {champ("horaires", "Horaires")}
      {champ("gestionnaire", "Gestionnaire")}
      {champ("sources", "Sources")}
      <label className="text-sm">
        <span className="etiquette">Fiabilité</span>
        <select name="fiabilite" defaultValue={fiche.fiabilite ?? "B"} className="champ">
          <option value="A">A : source officielle ou deux sources</option>
          <option value="B">B : une seule source</option>
          <option value="C">C : à vérifier</option>
        </select>
      </label>
      {champ("remarques", "Remarques")}
      <label className="flex items-center gap-2 text-sm md:col-span-2">
        <input type="checkbox" name="propose_aux_vendeurs" defaultChecked={fiche.propose_aux_vendeurs ?? true} className="size-5 accent-vert" />
        Proposé aux vendeurs dans leur recherche
      </label>
    </div>
  );
}
