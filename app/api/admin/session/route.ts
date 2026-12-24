import { type NextRequest, NextResponse } from "next/server"
import { verifyAdminKey, createAdminSession, destroyAdminSession, adminKeyConfigured } from "@/lib/admin-auth"
import {
  attendre,
  connexionBloquee,
  enregistrerEchecConnexion,
  ipDepuisRequete,
  reinitialiserEchecsConnexion,
} from "@/lib/limitation"

export async function POST(request: NextRequest) {
  if (!(await adminKeyConfigured())) {
    return NextResponse.json(
      { error: "La clé administrateur n'est pas configurée sur le serveur (ADMIN_API_KEY)." },
      { status: 503 },
    )
  }

  const cleLimite = `admin-session:${ipDepuisRequete(request)}`
  const etat = connexionBloquee(cleLimite)
  if (etat.bloquee) {
    return NextResponse.json(
      { error: "Trop de tentatives. Réessayez plus tard." },
      { status: 429, headers: { "Retry-After": String(etat.retryAfterSec) } },
    )
  }

  try {
    const { key } = await request.json()
    if (typeof key !== "string" || !(await verifyAdminKey(key))) {
      const echec = enregistrerEchecConnexion(cleLimite)
      await attendre(echec.delaiMs)
      if (echec.bloquee) {
        return NextResponse.json(
          { error: "Trop de tentatives. Réessayez plus tard." },
          { status: 429, headers: { "Retry-After": String(echec.retryAfterSec) } },
        )
      }
      return NextResponse.json({ error: "Clé incorrecte" }, { status: 401 })
    }
    reinitialiserEchecsConnexion(cleLimite)
    await createAdminSession()
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: "Requête invalide" }, { status: 400 })
  }
}

export async function DELETE() {
  await destroyAdminSession()
  return NextResponse.json({ success: true })
}
