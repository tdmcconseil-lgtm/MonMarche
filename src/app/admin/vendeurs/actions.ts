"use server";

import { revalidatePath } from "next/cache";
import { exigerAdmin } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/server";

const METHODES = ["vu_au_marche", "placier", "appel"];

export async function validerPresence(donnees: FormData) {
  const admin = await exigerAdmin();
  const vendeurId = String(donnees.get("vendeurId"));
  const methode = String(donnees.get("methode"));
  if (!METHODES.includes(methode)) throw new Error("Méthode de vérification inconnue");
  const supabase = await creerClientServeur();
  const { error } = await supabase
    .from("vendeur_marches")
    .update({ etat: "valide", methode, motif_refus: null, decide_par: admin.id, decide_le: new Date().toISOString() })
    .match({ vendeur_id: vendeurId, marche_id: String(donnees.get("marcheId")) });
  if (error) throw new Error(error.message);
  // À brancher avec l'étape 2 : SMS « stand validé » au vendeur.
  revalidatePath(`/admin/vendeurs/${vendeurId}`);
}

export async function refuserPresence(donnees: FormData) {
  const admin = await exigerAdmin();
  const vendeurId = String(donnees.get("vendeurId"));
  const motif = String(donnees.get("motif") ?? "").trim();
  if (!motif) throw new Error("Le motif est obligatoire");
  const supabase = await creerClientServeur();
  const { error } = await supabase
    .from("vendeur_marches")
    .update({ etat: "refuse", methode: null, motif_refus: motif, decide_par: admin.id, decide_le: new Date().toISOString() })
    .match({ vendeur_id: vendeurId, marche_id: String(donnees.get("marcheId")) });
  if (error) throw new Error(error.message);
  revalidatePath(`/admin/vendeurs/${vendeurId}`);
}

export async function rouvrirPresence(donnees: FormData) {
  await exigerAdmin();
  const vendeurId = String(donnees.get("vendeurId"));
  const supabase = await creerClientServeur();
  const { error } = await supabase
    .from("vendeur_marches")
    .update({ etat: "a_verifier", methode: null, motif_refus: null, decide_par: null, decide_le: null })
    .match({ vendeur_id: vendeurId, marche_id: String(donnees.get("marcheId")) });
  if (error) throw new Error(error.message);
  revalidatePath(`/admin/vendeurs/${vendeurId}`);
}

export async function changerEtatVendeur(donnees: FormData) {
  await exigerAdmin();
  const vendeurId = String(donnees.get("vendeurId"));
  const suspendre = donnees.get("suspendre") === "oui";
  const motif = String(donnees.get("motif") ?? "").trim();
  if (suspendre && !motif) throw new Error("Le motif est obligatoire");
  const supabase = await creerClientServeur();
  const { error } = await supabase
    .from("vendeurs")
    .update({ etat: suspendre ? "suspendu" : "actif", motif_suspension: suspendre ? motif : null })
    .eq("id", vendeurId);
  if (error) throw new Error(error.message);
  revalidatePath(`/admin/vendeurs/${vendeurId}`);
  revalidatePath("/admin/vendeurs");
}
