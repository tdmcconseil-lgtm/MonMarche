-- Vérifie les droits et contrôles de la base. Les lignes « doit échouer » doivent renvoyer une erreur.
\set ON_ERROR_STOP 0
grant usage on schema public, auth to authenticated;
grant all on all tables in schema public to authenticated;
grant execute on all functions in schema auth to authenticated;
insert into auth.users(id,email,raw_user_meta_data) values ('00000000-0000-0000-0000-00000000000a','admin@x.fr','{"nom_complet":"Thibaut"}'),('00000000-0000-0000-0000-00000000000b','claire@x.fr','{"nom_complet":"Claire"}'),('00000000-0000-0000-0000-00000000000c','autre@x.fr','{}');
update profiles set role='admin' where email='admin@x.fr';
select email, role, nom_complet from profiles;
-- vendeur Claire
set role authenticated; set test.uid='00000000-0000-0000-0000-00000000000b';
update profiles set role='admin' where id=auth.uid(); -- doit échouer
insert into vendeurs(proprietaire,nom_stand,responsable,siret) values (auth.uid(),'Fromagerie Lemoine','Claire Lemoine','81234567800021');
insert into vendeurs(proprietaire,nom_stand,responsable,siret,etat) values ('00000000-0000-0000-0000-00000000000c','X','Y','81234567800021','actif'); -- doit échouer (autre propriétaire)
insert into vendeur_marches(vendeur_id,marche_id) select mon_vendeur(), id from marches where ref_source in ('78-024','78-025');
insert into vendeur_marches(vendeur_id,marche_id,etat,methode) select mon_vendeur(), id,'valide','appel' from marches where ref_source='78-021'; -- doit échouer
select count(*) as marches_visibles from marches;
insert into produits(vendeur_id,nom,mode,prix_kg_centimes,stock_habituel,allergenes) values (mon_vendeur(),'Comté 18 mois','poids',2690,4,'{lait}') returning id \gset
insert into produits(vendeur_id,nom,mode,prix_piece_centimes) values (mon_vendeur(),'Crottin','piece',340); -- doit échouer (poids moyen manquant)
insert into jours_marche(vendeur_id,marche_id,date,heure_limite) select mon_vendeur(), id, '2026-12-20','2026-12-19 18:00+01' from marches where ref_source='78-024'; -- doit échouer (pas validé)
update vendeurs set etat='suspendu' where proprietaire=auth.uid(); -- doit échouer
-- un autre utilisateur ne voit rien
set test.uid='00000000-0000-0000-0000-00000000000c';
select count(*) as vendeurs_vus_par_autre from vendeurs; select count(*) produits_vus from produits;
-- admin valide Carnot
set test.uid='00000000-0000-0000-0000-00000000000a';
update vendeur_marches set etat='valide' where marche_id=(select id from marches where ref_source='78-024'); -- doit échouer (méthode manquante)
update vendeur_marches set etat='valide', methode='placier', decide_par=auth.uid(), decide_le=now() where marche_id=(select id from marches where ref_source='78-024');
select count(*) as marches_vus_admin from marches;
-- Claire ouvre
set test.uid='00000000-0000-0000-0000-00000000000b';
insert into jours_marche(vendeur_id,marche_id,date,heure_limite) select mon_vendeur(), id, '2026-12-19','2026-12-18 18:00+01' from marches where ref_source='78-024'; -- doit échouer (samedi)
insert into jours_marche(vendeur_id,marche_id,date,heure_limite) select mon_vendeur(), id, '2026-12-20','2026-12-19 18:00+01' from marches where ref_source='78-024' returning id \gset j_
insert into jour_produits(jour_id,produit_id,nom,prix_kg_centimes,stock) values (:'j_id', :'id', 'Comté 18 mois', 2590, 4);
select j.date, p.nom, p.prix_kg_centimes from jours_marche j join jour_produits p on p.jour_id=j.id;
