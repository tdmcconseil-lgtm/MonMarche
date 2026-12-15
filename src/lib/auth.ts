import "server-only";
import { redirect } from "next/navigation";
import { creerClientServeur } from "@/lib/supabase/server";

export type Compte = { id: string; email: string | null; role: "vendeur" | "admin"; nomComplet: string | null };

/** Le compte connecté, vérifié auprès de Supabase, ou null. */
export async function compteConnecte(): Promise<Compte | null> {
  const supabase = await creerClientServeur();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) return null;
  const { data: profil } = await supabase.from("profiles").select("role, nom_complet, email").eq("id", id).single();
  if (!profil) return null;
  return { id, email: profil.email, role: profil.role, nomComplet: profil.nom_complet };
}

/** Réservé à l'admin : sinon, renvoie vers la connexion ou l'accueil. */
export async function exigerAdmin(): Promise<Compte> {
  const compte = await compteConnecte();
  if (!compte) redirect("/connexion?suite=/admin");
  if (compte.role !== "admin") redirect("/");
  return compte;
}
