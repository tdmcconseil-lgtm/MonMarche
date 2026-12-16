import Link from "next/link";
import { notFound } from "next/navigation";
import { creerClientServeur } from "@/lib/supabase/server";
import { enregistrerMarche } from "../actions";
import { ChampsMarche } from "../formulaire-marche";

export default async function FicheMarche({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await creerClientServeur();
  const { data: marche } = await supabase.from("marches").select("*").eq("id", id).single();
  if (!marche) notFound();
  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <Link href="/admin/marches" className="text-sm font-semibold text-vert">‹ Référentiel</Link>
      <h1 className="text-2xl font-bold">{marche.nom}</h1>
      {marche.ref_source && <p className="text-sm text-gris">Référence d&apos;origine : {marche.ref_source}</p>}
      <form action={enregistrerMarche} className="flex flex-col gap-4">
        <ChampsMarche fiche={marche} />
        <button className="btn self-start">Enregistrer</button>
      </form>
    </div>
  );
}
