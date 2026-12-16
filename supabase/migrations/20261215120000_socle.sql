-- Socle de l'étape 1 : comptes, référentiel des marchés, vendeurs, catalogue, jours de marché.
-- Les montants sont en centimes d'euro, les poids en grammes.

create extension if not exists unaccent;

-- ---------------------------------------------------------------------------
-- Comptes
-- ---------------------------------------------------------------------------

create type public.role_compte as enum ('vendeur', 'admin');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.role_compte not null default 'vendeur',
  nom_complet text,
  telephone text,
  email text,
  cree_le timestamptz not null default now()
);

comment on table public.profiles is 'Un profil par compte Supabase. Le rôle admin se donne à la main (voir README).';

-- Crée le profil à chaque inscription. Le rôle n'est jamais lu depuis les métadonnées
-- envoyées par le navigateur : tout nouveau compte est vendeur.
create function public.creer_profil()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nom_complet, telephone, email)
  values (
    new.id,
    new.raw_user_meta_data ->> 'nom_complet',
    new.raw_user_meta_data ->> 'telephone',
    new.email
  );
  return new;
end;
$$;

create trigger creer_profil_apres_inscription
  after insert on auth.users
  for each row execute function public.creer_profil();

create function public.est_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- ---------------------------------------------------------------------------
-- Référentiel des marchés (créé uniquement par la plateforme)
-- ---------------------------------------------------------------------------

create type public.fiabilite as enum ('A', 'B', 'C');

create table public.marches (
  id uuid primary key default gen_random_uuid(),
  ref_source text unique,                -- ex. « 78-024 » : n° de ligne du référentiel d'origine
  departement text not null,
  commune text not null,
  code_postal text not null,
  nom text not null,
  adresse text,
  jours_texte text,                      -- texte d'origine, ex. « dim (+ jeu ?) »
  jours smallint[] not null default '{}', -- jours de tenue sûrs, ISO : 1 = lundi … 7 = dimanche
  jours_incertains boolean not null default false,
  horaires text,
  format text,
  produits text,
  gestionnaire text,
  source_gestionnaire text,
  sources text,
  fiabilite public.fiabilite not null default 'B',
  remarques text,
  propose_aux_vendeurs boolean not null default true,
  latitude double precision,
  longitude double precision,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  constraint jours_valides check (jours <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[])
);

comment on column public.marches.propose_aux_vendeurs is
  'Faux pour les fiches non vérifiées (fiabilité C) : le vendeur ne les voit pas dans sa recherche.';

create index marches_commune_idx on public.marches (departement, commune);
create index marches_code_postal_idx on public.marches (code_postal);

-- ---------------------------------------------------------------------------
-- Vendeurs et rattachement aux marchés
-- ---------------------------------------------------------------------------

create type public.etat_vendeur as enum ('actif', 'suspendu');
create type public.etat_presence as enum ('a_verifier', 'valide', 'refuse');
create type public.methode_verification as enum ('vu_au_marche', 'placier', 'appel');

create table public.vendeurs (
  id uuid primary key default gen_random_uuid(),
  proprietaire uuid not null unique references public.profiles (id) on delete cascade,
  nom_stand text not null,
  responsable text not null,
  siret text not null,
  siret_etat text,                        -- réponse INSEE : 'A' actif, 'F' fermé
  siret_verifie_le timestamptz,
  activite text,                          -- ce que le vendeur déclare vendre
  etat public.etat_vendeur not null default 'actif',
  motif_suspension text,
  cree_le timestamptz not null default now(),
  constraint siret_14_chiffres check (siret ~ '^[0-9]{14}$')
);

-- Un stand virtuel par vendeur et par marché. La présence réelle se valide marché par marché.
create table public.vendeur_marches (
  vendeur_id uuid not null references public.vendeurs (id) on delete cascade,
  marche_id uuid not null references public.marches (id) on delete restrict,
  etat public.etat_presence not null default 'a_verifier',
  methode public.methode_verification,
  motif_refus text,
  decide_par uuid references public.profiles (id),
  decide_le timestamptz,
  demande_le timestamptz not null default now(),
  primary key (vendeur_id, marche_id),
  constraint validation_justifiee check (etat <> 'valide' or methode is not null),
  constraint refus_motive check (etat <> 'refuse' or motif_refus is not null)
);

create type public.etat_demande as enum ('a_traiter', 'ajoute', 'refuse');

-- « Mon marché n'est pas dans la liste » : le vendeur demande, la plateforme crée la fiche.
create table public.demandes_marche (
  id uuid primary key default gen_random_uuid(),
  vendeur_id uuid not null references public.vendeurs (id) on delete cascade,
  commune text not null,
  lieu text not null,
  jours_horaires text,
  etat public.etat_demande not null default 'a_traiter',
  marche_id uuid references public.marches (id),
  reponse text,
  traite_par uuid references public.profiles (id),
  traite_le timestamptz,
  cree_le timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Catalogue permanent (commun à tous les marchés du vendeur)
-- ---------------------------------------------------------------------------

create type public.type_produit as enum ('produit', 'panier');
create type public.mode_vente as enum ('poids', 'piece', 'les_deux');

create table public.produits (
  id uuid primary key default gen_random_uuid(),
  vendeur_id uuid not null references public.vendeurs (id) on delete cascade,
  type public.type_produit not null default 'produit',
  nom text not null,
  description text,
  contenu_panier text,                    -- panier composé : texte libre
  photo text,                             -- chemin dans le stockage Supabase
  mode public.mode_vente not null default 'poids',
  prix_kg_centimes integer check (prix_kg_centimes > 0),
  prix_piece_centimes integer check (prix_piece_centimes > 0),
  poids_moyen_g integer check (poids_moyen_g > 0),
  stock_habituel numeric(10, 3) check (stock_habituel >= 0), -- kg pour la vente au poids, sinon pièces
  allergenes text[] not null default '{}',
  sans_allergene boolean not null default false,
  bio boolean not null default false,
  origine text,
  visible boolean not null default true,  -- interrupteur hors saison
  supprime_le timestamptz,                -- suppression douce : les jours ouverts gardent le produit
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  constraint allergenes_reglementaires check (allergenes <@ array[
    'gluten', 'crustaces', 'oeufs', 'poissons', 'arachides', 'soja', 'lait', 'fruits_a_coque',
    'celeri', 'moutarde', 'sesame', 'sulfites', 'lupin', 'mollusques']::text[]),
  constraint sans_allergene_coherent check (not (sans_allergene and cardinality(allergenes) > 0)),
  constraint prix_selon_mode check (
    case
      when type = 'panier' then prix_piece_centimes is not null
      when mode = 'poids' then prix_kg_centimes is not null
      when mode = 'piece' then prix_piece_centimes is not null and poids_moyen_g is not null
      else prix_kg_centimes is not null and prix_piece_centimes is not null and poids_moyen_g is not null
    end)
);

comment on column public.produits.sans_allergene is
  'Le vendeur a coché « aucun allergène ». Sans allergènes ni cette case, le produit est signalé comme non renseigné.';

create index produits_vendeur_idx on public.produits (vendeur_id) where supprime_le is null;

create table public.produit_options (
  id uuid primary key default gen_random_uuid(),
  produit_id uuid not null references public.produits (id) on delete cascade,
  groupe text not null,                    -- ex. « Coupe », « Affinage »
  libelle text not null,                   -- ex. « râpé », « 24 mois »
  supplement_centimes integer not null default 0,
  supplement_par_kg boolean not null default false,
  ordre smallint not null default 0
);

-- ---------------------------------------------------------------------------
-- Jours de marché ouverts (déclinaison du catalogue pour un marché et une date)
-- ---------------------------------------------------------------------------

create type public.etat_jour as enum ('ouvert', 'ferme', 'annule');

create table public.jours_marche (
  id uuid primary key default gen_random_uuid(),
  vendeur_id uuid not null references public.vendeurs (id) on delete cascade,
  marche_id uuid not null references public.marches (id),
  date date not null,
  heure_limite timestamptz not null,       -- le client modifie ou annule jusque-là
  etat public.etat_jour not null default 'ouvert',
  ouvert_le timestamptz not null default now(),
  ouvert_par uuid references public.profiles (id),
  unique (vendeur_id, marche_id, date),
  constraint limite_avant_le_jour check (heure_limite < (date + 1)::timestamptz)
);

-- Prix et stock du jour, copiés à l'ouverture : modifier le catalogue ne touche pas un jour déjà ouvert.
create table public.jour_produits (
  jour_id uuid not null references public.jours_marche (id) on delete cascade,
  produit_id uuid not null references public.produits (id),
  nom text not null,
  prix_kg_centimes integer,
  prix_piece_centimes integer,
  stock numeric(10, 3) check (stock >= 0),
  propose boolean not null default true,
  primary key (jour_id, produit_id)
);

-- Ouvrir un jour : le vendeur doit être actif et validé sur ce marché, et la date doit être un jour de tenue.
create function public.verifier_ouverture_jour()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_etat public.etat_vendeur;
  v_presence public.etat_presence;
  v_jours smallint[];
begin
  select etat into v_etat from public.vendeurs where id = new.vendeur_id;
  if v_etat <> 'actif' then
    raise exception 'Compte vendeur suspendu : ouverture impossible';
  end if;
  select etat into v_presence from public.vendeur_marches
    where vendeur_id = new.vendeur_id and marche_id = new.marche_id;
  if v_presence is distinct from 'valide' then
    raise exception 'Le vendeur n''est pas validé sur ce marché';
  end if;
  select jours into v_jours from public.marches where id = new.marche_id;
  if not (extract(isodow from new.date)::smallint = any (v_jours)) then
    raise exception 'Ce marché ne se tient pas ce jour-là';
  end if;
  return new;
end;
$$;

create trigger verifier_ouverture_jour
  before insert or update of date, marche_id, vendeur_id on public.jours_marche
  for each row execute function public.verifier_ouverture_jour();

-- ---------------------------------------------------------------------------
-- Connexion « en tant que » : chaque session admin est tracée
-- ---------------------------------------------------------------------------

create table public.sessions_en_tant_que (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles (id),
  vendeur_id uuid not null references public.vendeurs (id) on delete cascade,
  debut timestamptz not null default now(),
  fin timestamptz
);

-- ---------------------------------------------------------------------------
-- Horodatage
-- ---------------------------------------------------------------------------

create function public.maj_modifie_le()
returns trigger
language plpgsql
as $$
begin
  new.modifie_le = now();
  return new;
end;
$$;

create trigger marches_modifie_le before update on public.marches
  for each row execute function public.maj_modifie_le();
create trigger produits_modifie_le before update on public.produits
  for each row execute function public.maj_modifie_le();

-- Seul un admin change un rôle, l'état d'un vendeur ou le résultat d'un contrôle SIRET.
-- (auth.uid() est nul pour les scripts serveur qui utilisent la clé de service.)
create function public.proteger_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.est_admin() and new.role is distinct from old.role then
    raise exception 'Seul un admin peut changer un rôle';
  end if;
  return new;
end;
$$;

create function public.proteger_etat_vendeur()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.est_admin() and (
      new.etat is distinct from old.etat
      or new.motif_suspension is distinct from old.motif_suspension
      or new.siret_etat is distinct from old.siret_etat
      or new.siret_verifie_le is distinct from old.siret_verifie_le
      or new.proprietaire is distinct from old.proprietaire) then
    raise exception 'Seul un admin peut changer ce champ';
  end if;
  return new;
end;
$$;

create trigger profiles_role_protege before update on public.profiles
  for each row execute function public.proteger_role();
create trigger vendeurs_etat_protege before update on public.vendeurs
  for each row execute function public.proteger_etat_vendeur();

-- ---------------------------------------------------------------------------
-- Droits (RLS)
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.marches enable row level security;
alter table public.vendeurs enable row level security;
alter table public.vendeur_marches enable row level security;
alter table public.demandes_marche enable row level security;
alter table public.produits enable row level security;
alter table public.produit_options enable row level security;
alter table public.jours_marche enable row level security;
alter table public.jour_produits enable row level security;
alter table public.sessions_en_tant_que enable row level security;

create function public.mon_vendeur()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.vendeurs where proprietaire = auth.uid();
$$;

-- Profils : chacun lit et modifie le sien (sauf le rôle) ; l'admin lit tout.
create policy profils_lecture on public.profiles for select
  using (id = auth.uid() or public.est_admin());
create policy profils_modification on public.profiles for update
  using (id = auth.uid() or public.est_admin())
  with check (id = auth.uid() or public.est_admin());

-- Marchés : fiches proposées lisibles par tous ; l'admin gère tout.
create policy marches_lecture on public.marches for select
  using (propose_aux_vendeurs or public.est_admin());
create policy marches_admin on public.marches for all
  using (public.est_admin()) with check (public.est_admin());

-- Vendeurs : le propriétaire crée et lit sa fiche ; seul l'admin change l'état.
create policy vendeurs_lecture on public.vendeurs for select
  using (proprietaire = auth.uid() or public.est_admin());
create policy vendeurs_creation on public.vendeurs for insert
  with check (proprietaire = auth.uid() and etat = 'actif' and siret_etat is null);
create policy vendeurs_modification on public.vendeurs for update
  using (proprietaire = auth.uid() or public.est_admin())
  with check (proprietaire = auth.uid() or public.est_admin());

-- Rattachement aux marchés : le vendeur demande (à vérifier) ; l'admin décide.
create policy vm_lecture on public.vendeur_marches for select
  using (vendeur_id = public.mon_vendeur() or public.est_admin());
create policy vm_demande on public.vendeur_marches for insert
  with check (vendeur_id = public.mon_vendeur() and etat = 'a_verifier');
create policy vm_admin on public.vendeur_marches for update
  using (public.est_admin()) with check (public.est_admin());
create policy vm_retrait on public.vendeur_marches for delete
  using (vendeur_id = public.mon_vendeur() or public.est_admin());

-- Demandes de marché.
create policy demandes_lecture on public.demandes_marche for select
  using (vendeur_id = public.mon_vendeur() or public.est_admin());
create policy demandes_creation on public.demandes_marche for insert
  with check (vendeur_id = public.mon_vendeur() and etat = 'a_traiter');
create policy demandes_admin on public.demandes_marche for update
  using (public.est_admin()) with check (public.est_admin());

-- Catalogue : le vendeur gère le sien ; l'admin aussi (aide à la saisie).
create policy produits_vendeur on public.produits for all
  using (vendeur_id = public.mon_vendeur() or public.est_admin())
  with check (vendeur_id = public.mon_vendeur() or public.est_admin());
create policy options_vendeur on public.produit_options for all
  using (exists (select 1 from public.produits p where p.id = produit_id and (p.vendeur_id = public.mon_vendeur() or public.est_admin())))
  with check (exists (select 1 from public.produits p where p.id = produit_id and (p.vendeur_id = public.mon_vendeur() or public.est_admin())));

-- Jours de marché.
create policy jours_vendeur on public.jours_marche for all
  using (vendeur_id = public.mon_vendeur() or public.est_admin())
  with check (vendeur_id = public.mon_vendeur() or public.est_admin());
create policy jour_produits_vendeur on public.jour_produits for all
  using (exists (select 1 from public.jours_marche j where j.id = jour_id and (j.vendeur_id = public.mon_vendeur() or public.est_admin())))
  with check (exists (select 1 from public.jours_marche j where j.id = jour_id and (j.vendeur_id = public.mon_vendeur() or public.est_admin())));

-- Sessions « en tant que » : admin seulement.
create policy en_tant_que_admin on public.sessions_en_tant_que for all
  using (public.est_admin()) with check (public.est_admin() and admin_id = auth.uid());
