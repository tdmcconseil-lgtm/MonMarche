// Transforme le tableur du référentiel en SQL d'import (insertion ou mise à jour, sans doublon).
//
//   node scripts/importer-referentiel.mts data/referentiel/marches-yvelines-v1.xlsx 78 > supabase/seed.sql
//
// Chaque marché garde une clé stable « <département>-<n° de ligne> » (ex. 78-024) : relancer l'import
// met à jour les fiches existantes sans toucher aux vendeurs qui y sont rattachés.
// Les fiches de fiabilité C ne sont pas proposées aux vendeurs tant qu'elles ne sont pas vérifiées.

import ExcelJS from "exceljs";
import { lireJours } from "../src/lib/referentiel/jours.ts";

const [fichier, departement = "78"] = process.argv.slice(2);
if (!fichier) {
  console.error("Usage : node scripts/importer-referentiel.mts <fichier.xlsx> [département]");
  process.exit(1);
}

const COLONNES = {
  numero: "N°",
  commune: "Commune",
  codePostal: "CP",
  nom: "Marché",
  adresse: "Lieu / adresse",
  jours: "Jours",
  horaires: "Horaires",
  format: "Format",
  produits: "Produits",
  gestionnaire: "Gestionnaire",
  sourceGestionnaire: "Source gestionnaire",
  sources: "Sources jours/horaires",
  fiabilite: "Fiabilité",
  remarques: "Remarques",
} as const;

function texte(v: ExcelJS.CellValue): string | null {
  if (v === null || v === undefined) return null;
  if (typeof v === "object" && "richText" in v) return v.richText.map((r) => r.text).join("").trim() || null;
  if (typeof v === "object" && "text" in v) return String(v.text).trim() || null;
  return String(v).trim() || null;
}

function sql(v: string | number | boolean | null): string {
  if (v === null) return "null";
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  return `'${v.replace(/'/g, "''")}'`;
}

const classeur = new ExcelJS.Workbook();
await classeur.xlsx.readFile(fichier);
const feuille = classeur.getWorksheet("Marchés");
if (!feuille) throw new Error("Onglet « Marchés » introuvable");

const entetes = new Map<string, number>();
feuille.getRow(1).eachCell((cellule, col) => entetes.set(String(cellule.value).trim(), col));
for (const nom of Object.values(COLONNES)) {
  if (!entetes.has(nom)) throw new Error(`Colonne « ${nom} » introuvable`);
}

const lignes: string[] = [];
let incertains = 0;
feuille.eachRow((ligne, n) => {
  if (n === 1) return;
  const lire = (cle: keyof typeof COLONNES) => texte(ligne.getCell(entetes.get(COLONNES[cle])!).value);
  const numero = lire("numero");
  const nom = lire("nom");
  if (!numero || !nom) return;
  const { jours, incertains: douteux } = lireJours(lire("jours"));
  if (douteux) incertains++;
  const fiabilite = (lire("fiabilite") ?? "B").toUpperCase();
  if (!["A", "B", "C"].includes(fiabilite)) throw new Error(`Fiabilité inconnue ligne ${n} : ${fiabilite}`);
  const ref = `${departement}-${numero.padStart(3, "0")}`;
  lignes.push(
    `(${[
      sql(ref), sql(departement), sql(lire("commune")), sql(lire("codePostal")), sql(nom), sql(lire("adresse")),
      sql(lire("jours")), `'{${jours.join(",")}}'::smallint[]`, sql(douteux), sql(lire("horaires")), sql(lire("format")),
      sql(lire("produits")), sql(lire("gestionnaire")), sql(lire("sourceGestionnaire")), sql(lire("sources")),
      `'${fiabilite}'::public.fiabilite`, sql(lire("remarques")), sql(fiabilite !== "C"),
    ].join(", ")})`,
  );
});

process.stdout.write(`-- Généré par scripts/importer-referentiel.mts depuis ${fichier.split("/").pop()} : ${lignes.length} marchés, ${incertains} aux jours incertains.
-- Ne pas modifier à la main : corriger le tableur ou la fiche dans l'admin.

insert into public.marches (
  ref_source, departement, commune, code_postal, nom, adresse, jours_texte, jours, jours_incertains, horaires,
  format, produits, gestionnaire, source_gestionnaire, sources, fiabilite, remarques, propose_aux_vendeurs
) values
${lignes.join(",\n")}
on conflict (ref_source) do update set
  commune = excluded.commune,
  code_postal = excluded.code_postal,
  nom = excluded.nom,
  adresse = excluded.adresse,
  jours_texte = excluded.jours_texte,
  jours = excluded.jours,
  jours_incertains = excluded.jours_incertains,
  horaires = excluded.horaires,
  format = excluded.format,
  produits = excluded.produits,
  gestionnaire = excluded.gestionnaire,
  source_gestionnaire = excluded.source_gestionnaire,
  sources = excluded.sources,
  fiabilite = excluded.fiabilite,
  remarques = excluded.remarques;
`);
console.error(`${lignes.length} marchés exportés (${incertains} aux jours incertains).`);
