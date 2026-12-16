"use client";

import Link from "next/link";
import { useActionState } from "react";
import { seConnecter, type EtatFormulaire } from "./actions";

export function FormulaireConnexion({ suite }: { suite: string }) {
  const [etat, action, enCours] = useActionState<EtatFormulaire, FormData>(seConnecter, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="suite" value={suite} />
      <div>
        <label className="etiquette" htmlFor="email">E-mail</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="champ" />
      </div>
      <div>
        <label className="etiquette" htmlFor="motDePasse">Mot de passe</label>
        <input id="motDePasse" name="motDePasse" type="password" autoComplete="current-password" required className="champ" />
      </div>
      {etat.erreur && <p role="alert" className="rounded-lg bg-[#f7d9d0] p-3 text-sm text-[#8a2a12]">{etat.erreur}</p>}
      <button className="btn" disabled={enCours}>Me connecter</button>
      <Link href="/mot-de-passe" className="text-sm font-semibold text-vert underline">Mot de passe oublié</Link>
    </form>
  );
}
