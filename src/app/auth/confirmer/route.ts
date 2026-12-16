import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { creerClientServeur } from "@/lib/supabase/server";

// Lien reçu par e-mail (confirmation d'inscription, nouveau mot de passe).
export async function GET(requete: NextRequest) {
  const { searchParams } = requete.nextUrl;
  const jeton = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const suiteBrute = searchParams.get("suite") ?? "/";
  const suite = suiteBrute.startsWith("/") && !suiteBrute.startsWith("//") ? suiteBrute : "/";

  if (jeton && type) {
    const supabase = await creerClientServeur();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: jeton });
    if (!error) return NextResponse.redirect(new URL(suite, requete.url));
  }
  return NextResponse.redirect(new URL("/connexion?erreur=lien", requete.url));
}
