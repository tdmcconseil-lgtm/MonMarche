import { FormulaireNouveau } from "../formulaire";

export default function NouveauMotDePasse() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-5 px-5 py-10">
      <h1 className="text-3xl font-bold">Nouveau mot de passe</h1>
      <FormulaireNouveau />
    </main>
  );
}
