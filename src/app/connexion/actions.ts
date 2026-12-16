"use server";

import { redirect } from "next/navigation";
import { creerClientServeur } from "@/lib/supabase/server";

export type EtatFormulaire = { erreur?: string; message?: string };

function suiteSure(suite: FormDataEntryValue | null): string {
  const s = typeof suite === "string" ? suite : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/";
}

export async function seConnecter(_: EtatFormulaire, donnees: FormData): Promise<EtatFormulaire> {
  const supabase = await creerClientServeur();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: String(donnees.get("email") ?? "").trim(),
    password: String(donnees.get("motDePasse") ?? ""),
  });
  if (error || !data.user) return { erreur: "E-mail ou mot de passe incorrect." };

  const { data: profil } = await supabase.from("profiles").select("role").eq("id", data.user.id).single();
  const suite = suiteSure(donnees.get("suite"));
  redirect(suite !== "/" ? suite : profil?.role === "admin" ? "/admin" : "/");
}

export async function seDeconnecter() {
  const supabase = await creerClientServeur();
  await supabase.auth.signOut();
  redirect("/connexion");
}

export async function demanderNouveauMotDePasse(_: EtatFormulaire, donnees: FormData): Promise<EtatFormulaire> {
  const supabase = await creerClientServeur();
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  await supabase.auth.resetPasswordForEmail(String(donnees.get("email") ?? "").trim(), {
    redirectTo: `${site}/auth/confirmer?suite=/mot-de-passe/nouveau`,
  });
  // Même réponse que le compte existe ou non.
  return { message: "Si un compte existe avec cette adresse, un lien vient de vous être envoyé par e-mail." };
}

export async function changerMotDePasse(_: EtatFormulaire, donnees: FormData): Promise<EtatFormulaire> {
  const motDePasse = String(donnees.get("motDePasse") ?? "");
  if (motDePasse.length < 8) return { erreur: "8 caractères au moins." };
  const supabase = await creerClientServeur();
  const { error } = await supabase.auth.updateUser({ password: motDePasse });
  if (error) return { erreur: "Le lien a expiré. Recommencez la demande." };
  redirect("/connexion");
}
