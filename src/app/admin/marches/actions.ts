"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigerAdmin } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/server";

function lireFiche(donnees: FormData) {
  const texte = (cle: string) => {
    const v = String(donnees.get(cle) ?? "").trim();
    return v || null;
  };
  const fiabilite = String(donnees.get("fiabilite"));
  if (!["A", "B", "C"].includes(fiabilite)) throw new Error("Fiabilité inconnue");
  const jours = donnees.getAll("jours").map(Number).filter((j) => j >= 1 && j <= 7);
  const commune = texte("commune");
  const nom = texte("nom");
  const codePostal = texte("code_postal");
  if (!commune || !nom || !codePostal) throw new Error("Commune, code postal et nom sont obligatoires");
  return {
    departement: codePostal.slice(0, 2),
    commune,
    code_postal: codePostal,
    nom,
    adresse: texte("adresse"),
    jours,
    jours_texte: texte("jours_texte"),
    jours_incertains: donnees.get("jours_incertains") === "on",
    horaires: texte("horaires"),
    gestionnaire: texte("gestionnaire"),
    sources: texte("sources"),
    fiabilite,
    remarques: texte("remarques"),
    propose_aux_vendeurs: donnees.get("propose_aux_vendeurs") === "on",
  };
}

export async function enregistrerMarche(donnees: FormData) {
  await exigerAdmin();
  const supabase = await creerClientServeur();
  const id = String(donnees.get("id") ?? "");
  const fiche = lireFiche(donnees);
  const { error } = id
    ? await supabase.from("marches").update(fiche).eq("id", id)
    : await supabase.from("marches").insert(fiche);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/marches");
  redirect("/admin/marches");
}

/** Demande « mon marché n'est pas dans la liste » : crée la fiche et rattache le vendeur, à vérifier. */
export async function accepterDemande(donnees: FormData) {
  const admin = await exigerAdmin();
  const supabase = await creerClientServeur();
  const demandeId = String(donnees.get("demandeId"));
  const { data: demande } = await supabase.from("demandes_marche").select("vendeur_id, etat").eq("id", demandeId).single();
  if (!demande || demande.etat !== "a_traiter") throw new Error("Demande introuvable ou déjà traitée");
  const { data: marche, error } = await supabase.from("marches").insert(lireFiche(donnees)).select("id").single();
  if (error || !marche) throw new Error(error?.message ?? "Création impossible");
  const lien = await supabase.from("vendeur_marches").insert({ vendeur_id: demande.vendeur_id, marche_id: marche.id });
  if (lien.error) throw new Error(lien.error.message);
  await supabase
    .from("demandes_marche")
    .update({ etat: "ajoute", marche_id: marche.id, traite_par: admin.id, traite_le: new Date().toISOString() })
    .eq("id", demandeId);
  // À brancher : e-mail au vendeur « votre marché a été ajouté ».
  revalidatePath("/admin/demandes");
}

export async function refuserDemande(donnees: FormData) {
  const admin = await exigerAdmin();
  const reponse = String(donnees.get("reponse") ?? "").trim();
  if (!reponse) throw new Error("La réponse au vendeur est obligatoire");
  const supabase = await creerClientServeur();
  const { error } = await supabase
    .from("demandes_marche")
    .update({ etat: "refuse", reponse, traite_par: admin.id, traite_le: new Date().toISOString() })
    .eq("id", String(donnees.get("demandeId")))
    .eq("etat", "a_traiter");
  if (error) throw new Error(error.message);
  revalidatePath("/admin/demandes");
}
