"use client";

import { useActionState } from "react";
import { changerMotDePasse, demanderNouveauMotDePasse, type EtatFormulaire } from "../connexion/actions";

export function FormulaireDemande() {
  const [etat, action, enCours] = useActionState<EtatFormulaire, FormData>(demanderNouveauMotDePasse, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <div>
        <label className="etiquette" htmlFor="email">E-mail</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="champ" />
      </div>
      {etat.message && <p role="status" className="rounded-lg bg-vert-clair p-3 text-sm">{etat.message}</p>}
      <button className="btn" disabled={enCours}>Recevoir un lien</button>
    </form>
  );
}

export function FormulaireNouveau() {
  const [etat, action, enCours] = useActionState<EtatFormulaire, FormData>(changerMotDePasse, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <div>
        <label className="etiquette" htmlFor="motDePasse">Nouveau mot de passe (8 caractères au moins)</label>
        <input id="motDePasse" name="motDePasse" type="password" autoComplete="new-password" minLength={8} required className="champ" />
      </div>
      {etat.erreur && <p role="alert" className="rounded-lg bg-[#f7d9d0] p-3 text-sm text-[#8a2a12]">{etat.erreur}</p>}
      <button className="btn" disabled={enCours}>Enregistrer</button>
    </form>
  );
}
