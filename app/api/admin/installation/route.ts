import { NextResponse } from "next/server"
import { createAdminSession } from "@/lib/admin-auth"
import {
  definirCleAdmin,
  hacherCle,
  lireCleAdmin,
} from "@/lib/cle-admin"

/**
 * Installation de la clé d'administration — POST unique.
 *
 * Si une empreinte `cle_admin` existe déjà en base : 404, comme
 * la page — l'installation est à usage unique et se verrouille
 * définitivement. Sinon : le SHA-256 du mot de passe reçu est
 * enregistré dans la table `parametres` (la clé brute n'est
 * jamais stockée), la session d'administration est créée (même
 * cookie que la connexion normale) et le client part sur /admin.
 *
 * Sans base du site configurée, l'écriture est impossible : 503,
 * comme les autres fonctions du site dans cet état.
 */
export async function POST(req: Request) {
  if (await lireCleAdmin()) {
    return NextResponse.json({ error: "Page introuvable." }, { status: 404 })
  }
  const corps = (await req.json().catch(() => null)) as {
    password?: unknown
  } | null
  const motDePasse =
    typeof corps?.password === "string" ? corps.password : ""
  if (!motDePasse) {
    return NextResponse.json(
      { error: "Mot de passe manquant." },
      { status: 400 }
    )
  }
  // Re-vérification juste avant l'écriture : deux installations
  // simultanées ne doivent pas s'écraser l'une l'autre.
  if (await lireCleAdmin()) {
    return NextResponse.json({ error: "Page introuvable." }, { status: 404 })
  }
  const empreinte = await hacherCle(motDePasse)
  try {
    await definirCleAdmin(empreinte)
  } catch {
    return NextResponse.json(
      {
        error:
          "La base du site n'est pas configurée : installation impossible pour le moment.",
      },
      { status: 503 }
    )
  }
  await createAdminSession()
  return NextResponse.json({ ok: true })
}
