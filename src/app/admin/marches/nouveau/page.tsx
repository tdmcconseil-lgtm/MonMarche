import Link from "next/link";
import { enregistrerMarche } from "../actions";
import { ChampsMarche } from "../formulaire-marche";

export default function NouveauMarche() {
  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <Link href="/admin/marches" className="text-sm font-semibold text-vert">‹ Référentiel</Link>
      <h1 className="text-2xl font-bold">Nouvelle fiche marché</h1>
      <form action={enregistrerMarche} className="flex flex-col gap-4">
        <ChampsMarche />
        <button className="btn self-start">Ajouter au référentiel</button>
      </form>
    </div>
  );
}
