/**
 * GET /api/console/compteurs — compteurs du site pour la console
 * indépendante (§28) : { avisEnAttente, messagesNonLus }, deux
 * nombres, jamais de contenu.
 *
 * Remplace l'ancien pont /api/compteurs (jeton d'administration
 * partagé) : l'authentification est désormais la SIGNATURE HMAC
 * console↔site (SECRET_CONSOLE_SITE). Sans signature valide : 401.
 *
 * Sans base configurée, la route répond { nonConfigure: true } :
 * la console affiche alors « — » pour la part du site, sans erreur.
 */
import { NextResponse } from 'next/server'
import { obtenirDepotSite } from '@/lib/avis-messages'
import { appelSiteVerifie, nonAutorise } from '@/lib/console-api'

export const dynamic = 'force-dynamic'

export async function GET(requete: Request) {
  const corps = await appelSiteVerifie(requete)
  if (corps === null) return nonAutorise()
  const depot = obtenirDepotSite()
  if (!depot) {
    return NextResponse.json({ nonConfigure: true })
  }
  try {
    const [avisEnAttente, messagesNonLus] = await Promise.all([
      depot.listerAvis('en_attente'),
      depot.compterMessagesNonLus(),
    ])
    return NextResponse.json({
      avisEnAttente: avisEnAttente.length,
      messagesNonLus,
    })
  } catch (erreur) {
    console.error('[console/compteurs] lecture impossible :', erreur)
    return NextResponse.json({ nonConfigure: true })
  }
}
