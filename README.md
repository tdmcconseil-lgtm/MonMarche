# Mettez-m'en de côté (nom provisoire)

Plateforme où chaque marchand d'un marché de plein air ouvre un stand virtuel ; les clients réservent et retirent leur commande au stand le jour du marché.

Stack : Next.js 16 (App Router) + Supabase (base, comptes, photos), hébergement visé chez OVH (serveur Node autonome).

## État : étape 1, socle

L'étape 1 vise un seul résultat : **un vendeur crée son catalogue et ouvre un jour de marché**. Ce dépôt contient pour l'instant le socle, qui ne dépend pas des écrans encore en validation sur la maquette :

- **Modèle de données** (`supabase/migrations/`) : comptes, référentiel des marchés, vendeurs, rattachement vendeur-marché validé marché par marché, demandes de marché, catalogue (poids, pièce ou les deux, options, 14 allergènes, bio, origine, paniers composés), jours de marché avec prix et stock du jour copiés à l'ouverture, traces de connexion « en tant que ».
- **Droits** (RLS) : un vendeur ne voit que ses données ; seul l'admin valide une présence, suspend un compte ou change un rôle ; un jour ne s'ouvre que sur un marché validé, à un jour de tenue, compte actif.
- **Import du référentiel** : 108 marchés des Yvelines (`data/referentiel/`), relançable sans doublon.
- **Écrans admin** : pilote (jalon 1), vendeurs (validation par marché, refus motivé, suspension), demandes de marché (création de la fiche et rattachement du vendeur), référentiel (recherche, filtre de fiabilité, correction, nouvelle fiche).
- **Comptes** : connexion, mot de passe oublié, déconnexion.

Les écrans vendeur (inscription, choix du marché, catalogue, ouverture d'un jour, aperçu client) viendront une fois les enchaînements validés sur la maquette.

## Démarrer en local

1. Créer un projet Supabase (région UE), puis copier `.env.example` en `.env.local` et le remplir.
2. Appliquer la base : coller `supabase/migrations/20261215120000_socle.sql` puis `supabase/seed.sql` dans l'éditeur SQL de Supabase (ou `supabase db push` avec la CLI liée au projet).
3. Créer son compte dans Supabase (Authentication > Users), puis le passer admin :
   ```sql
   update public.profiles set role = 'admin' where email = 'votre@adresse.fr';
   ```
4. `npm install` puis `npm run dev`, et ouvrir http://localhost:3000/admin.

Dans Supabase, régler Authentication > URL Configuration sur l'adresse du site, et le modèle d'e-mail « Reset password » pour pointer vers `{{ .SiteURL }}/auth/confirmer?token_hash={{ .TokenHash }}&type=recovery&suite=/mot-de-passe/nouveau`.

## Commandes

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` | Construction (sortie `standalone` pour OVH) |
| `npm test` | Tests unitaires (lecture des jours, SIRET, prix) |
| `npm run typecheck` / `npm run lint` | Vérifications |
| `npm run referentiel` | Régénère `supabase/seed.sql` depuis le tableur |

Les droits de la base se vérifient sur un PostgreSQL local, avec un schéma `auth` simulé :

```sh
createdb essai
psql -d essai -f supabase/tests/00_auth_simule.sql -f supabase/migrations/20261215120000_socle.sql -f supabase/seed.sql -f supabase/tests/10_droits.sql
```

Chaque ligne marquée « doit échouer » dans `10_droits.sql` doit renvoyer une erreur.

## Déploiement chez OVH

`npm run build` produit `.next/standalone/`. Sur le serveur : copier ce dossier avec `.next/static` (dans `.next/standalone/.next/static`) et `public/`, puis lancer `node server.js` derrière le serveur web (port via `PORT`). Les variables d'environnement sont les mêmes qu'en local.

## Règles du référentiel

- Chaque fiche garde une référence d'origine stable (`78-024`) ; relancer l'import met à jour sans toucher aux vendeurs rattachés ni au choix « proposé aux vendeurs ».
- Les jours entre parenthèses ou suivis de « ? » sont marqués « à confirmer » et ne servent pas aux ouvertures.
- Les fiches de fiabilité C ne sont pas proposées aux vendeurs tant qu'elles ne sont pas vérifiées.
- Les coordonnées GPS (pour « autour de moi ») ne sont pas encore renseignées.

## Reste à faire pour finir l'étape 1

- Écrans vendeur, après validation de la maquette V3.
- Contrôle du SIRET auprès de l'API Sirene de l'INSEE (clé à créer), à l'inscription.
- Connexion « en tant que » depuis la fiche vendeur.
- E-mails : rappel d'ouverture, marché ajouté, refus ; SMS de validation.
- Coordonnées des marchés pour la recherche « autour de moi ».
