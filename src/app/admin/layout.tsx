import Link from "next/link";
import { exigerAdmin } from "@/lib/auth";
import { seDeconnecter } from "@/app/connexion/actions";

const LIENS = [
  { href: "/admin", libelle: "Pilote" },
  { href: "/admin/vendeurs", libelle: "Vendeurs" },
  { href: "/admin/demandes", libelle: "Demandes de marchés" },
  { href: "/admin/marches", libelle: "Référentiel" },
];

export default async function LayoutAdmin({ children }: { children: React.ReactNode }) {
  const compte = await exigerAdmin();
  return (
    <div className="flex min-h-screen flex-wrap">
      <nav className="flex w-full flex-col gap-1 bg-[#22452c] p-4 text-white md:w-60">
        <p className="font-titre text-lg font-bold">Mettez-m&apos;en de côté</p>
        <p className="mb-4 text-xs text-white/70">Administration · {compte.nomComplet ?? compte.email}</p>
        {LIENS.map((l) => (
          <Link key={l.href} href={l.href} className="rounded-lg px-3 py-2 text-sm font-semibold hover:bg-white/10">
            {l.libelle}
          </Link>
        ))}
        <form action={seDeconnecter} className="mt-auto pt-6">
          <button className="text-sm text-white/80 underline">Me déconnecter</button>
        </form>
      </nav>
      <main className="min-w-0 flex-[999_1_560px] bg-white p-6 md:p-8">{children}</main>
    </div>
  );
}
