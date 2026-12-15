// Formes des lignes lues dans Supabase par les écrans. À remplacer par les types générés
// (`supabase gen types typescript`) une fois le projet Supabase créé.

export type EtatPresence = "a_verifier" | "valide" | "refuse";
export type Fiabilite = "A" | "B" | "C";

export type MarcheResume = { id: string; nom: string; commune: string; jours_texte: string | null; gestionnaire: string | null };

export type VendeurMarche = {
  marche_id: string;
  etat: EtatPresence;
  methode: "vu_au_marche" | "placier" | "appel" | null;
  motif_refus: string | null;
  decide_le: string | null;
  marches: MarcheResume;
};

export type ProduitResume = {
  id: string;
  nom: string;
  type: "produit" | "panier";
  visible: boolean;
  allergenes: string[];
  sans_allergene: boolean;
  supprime_le: string | null;
};

export type LigneVendeur = {
  id: string;
  nom_stand: string;
  responsable: string;
  siret: string;
  etat: "actif" | "suspendu";
  cree_le: string;
  vendeur_marches: Pick<VendeurMarche, "etat" | "marches">[];
  produits: { count: number }[];
};

export type LigneMarche = {
  id: string;
  commune: string;
  code_postal: string;
  nom: string;
  jours_texte: string | null;
  jours_incertains: boolean;
  gestionnaire: string | null;
  fiabilite: Fiabilite;
  propose_aux_vendeurs: boolean;
  vendeur_marches: { etat: EtatPresence }[];
};

export type LigneDemande = {
  id: string;
  commune: string;
  lieu: string;
  jours_horaires: string | null;
  etat: "a_traiter" | "ajoute" | "refuse";
  reponse: string | null;
  cree_le: string;
  vendeurs: { nom_stand: string } | null;
};
