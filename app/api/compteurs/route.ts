import { NextResponse } from 'next/server'
import { clePontValide } from '@/lib/admin-auth'
import { obtenirDepotSite } from '@/lib/avis-messages'

/**
 * GET /api/compteurs — pont de compteurs site → console
 * (Phase 4 du plan console ; constat n°5 de l'état des lieux).
 *
 * La console d'administration vit dans la boutique ; les avis
 * services et les messages vivent ici. Cette route répond donc,
 * à la seule console, deux NOMBRES — jamais aucun contenu :
 * { avisEnAttente, messagesNonLus }.
 *
 * Authentification : le jeton d'administration partagé, en
 * en-tête « x-admin-key » ou « Authorization: Bearer … »,
 * comparé en temps constant par clePontValide — l'empreinte de
 * la clé si elle a été définie en base (elle fait foi des deux
 * côtés du pont), sinon la clé brute contre ADMIN_API_KEY.
 * Sans jeton valide : 401.
 *
 * Sans base configurée (état actuel de production), la route
 * répond { nonConfigure: true } : la console affiche alors « — »
 * pour la part du site, sans erreur.
 */

export const dynamic = 'force-dynamic'

async function clePartageeValide(requete: Request): Promise<boolean> {
  const directe = requete.headers.get('x-admin-key')
  if (directe && (await clePontValide(directe))) return true
  const autorisation = requete.headers.get('authorization') || ''
  const bearer = autorisation.replace(/^Bearer\s+/i, '')
  return bearer !== '' && (await clePontValide(bearer))
}

export async function GET(requete: Request) {
  if (!(await clePartageeValide(requete))) {
    return NextResponse.json({ erreur: 'Non autorisé.' }, { status: 401 })
  }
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
    console.error('[compteurs] lecture impossible :', erreur)
    return NextResponse.json({ nonConfigure: true })
  }
}
