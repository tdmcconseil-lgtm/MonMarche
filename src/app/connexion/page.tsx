import { FormulaireConnexion } from "./formulaire";

export default async function Connexion({ searchParams }: { searchParams: Promise<{ suite?: string }> }) {
  const { suite } = await searchParams;
  return (
    <main className="mx-auto flex max-w-md flex-col gap-5 px-5 py-10">
      <h1 className="text-3xl font-bold">Me connecter</h1>
      <FormulaireConnexion suite={suite ?? "/"} />
    </main>
  );
}
