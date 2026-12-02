/**
 * Garde partagée des routes /api/console/* du site (ARCHITECTURE
 * §28, côté boutique) : signature HMAC console↔site
 * (SECRET_CONSOLE_SITE) vérifiée sur le corps brut ; sinon 401,
 * sans aucun détail.
 */
import { NextResponse } from 'next/server'
import { corpsVerifie } from './signature-console'

/** Réponse 401 uniforme des routes console. */
export function nonAutorise(): NextResponse {
  return NextResponse.json({ erreur: 'Non autorisé.' }, { status: 401 })
}

/**
 * Vérifie la signature d'un appel console↔site et renvoie le corps
 * brut ; null si la signature est invalide ou le secret absent.
 */
export async function appelSiteVerifie(
  requete: Request,
): Promise<string | null> {
  const chemin = new URL(requete.url).pathname
  return corpsVerifie(requete, process.env.SECRET_CONSOLE_SITE, chemin)
}
