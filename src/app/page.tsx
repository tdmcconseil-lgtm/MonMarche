import Link from "next/link";

export default function Accueil() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-5 px-5 py-10">
      <p className="font-titre text-xl font-bold text-vert">Mettez-m&apos;en de côté</p>
      <div className="rounded-2xl bg-creme p-5">
        <h1 className="text-3xl leading-tight font-bold text-[#5e3a1f]">
          Vos clients réservent.
          <br />
          Vous préparez.
          <br />
          Ils retirent au stand.
        </h1>
      </div>
      <p className="rounded-lg bg-vert-clair p-3 text-sm text-[#24502f]">
        Gratuit pendant le lancement. Ensuite, 3 % au plus sur les commandes, rien pour vos clients.
      </p>
      <p className="text-sm text-gris">
        L&apos;inscription des marchands ouvre bientôt : les écrans sont en cours de validation.
      </p>
      <Link href="/connexion" className="btn-secondaire">
        J&apos;ai déjà un compte
      </Link>
    </main>
  );
}
