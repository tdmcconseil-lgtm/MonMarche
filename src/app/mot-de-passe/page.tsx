import { FormulaireDemande } from "./formulaire";

export default function MotDePasseOublie() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-5 px-5 py-10">
      <h1 className="text-3xl font-bold">Mot de passe oublié</h1>
      <FormulaireDemande />
    </main>
  );
}
