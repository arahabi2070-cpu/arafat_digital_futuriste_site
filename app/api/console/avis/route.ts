/**
 * Avis services pour la console indépendante (§28) : GET = tous
 * les avis + l'état de la base ; PATCH = modération { id, statut }
 * (approuver, masquer, remettre en attente) ; DELETE =
 * suppression { id }. Mêmes règles que l'administration
 * historique du site. Appels signés (SECRET_CONSOLE_SITE).
 * Sans base, GET répond { baseConfiguree: false, avis: [] }.
 */
import { NextResponse } from 'next/server'
import {
  obtenirDepotSite,
  type StatutAvisService,
} from '@/lib/avis-messages'
import { appelSiteVerifie, nonAutorise } from '@/lib/console-api'
import { parserJson } from '@/lib/signature-console'

const STATUTS: StatutAvisService[] = ['en_attente', 'approuve', 'masque']

export async function GET(requete: Request) {
  const corps = await appelSiteVerifie(requete)
  if (corps === null) return nonAutorise()
  const depot = obtenirDepotSite()
  if (!depot) {
    return NextResponse.json({ baseConfiguree: false, avis: [] })
  }
  try {
    const avis = await depot.listerAvis()
    return NextResponse.json({ baseConfiguree: true, avis })
  } catch (erreur) {
    console.error('[console/avis] lecture impossible :', erreur)
    return NextResponse.json({
      baseConfiguree: true,
      avis: [],
      erreurLecture: true,
    })
  }
}

export async function PATCH(requete: Request) {
  const corps = await appelSiteVerifie(requete)
  if (corps === null) return nonAutorise()
  const depot = obtenirDepotSite()
  if (!depot) {
    return NextResponse.json(
      { erreur: 'Base de données non configurée.' },
      { status: 503 },
    )
  }
  const donnees = parserJson<{ id?: unknown; statut?: unknown }>(corps)
  const id = typeof donnees?.id === 'string' ? donnees.id : ''
  const statut = donnees?.statut as StatutAvisService
  if (!id || !STATUTS.includes(statut)) {
    return NextResponse.json(
      { erreur: 'Champs « id » et « statut » (valide) requis.' },
      { status: 400 },
    )
  }
  await depot.definirStatutAvis(id, statut)
  return NextResponse.json({ ok: true, statut })
}

export async function DELETE(requete: Request) {
  const corps = await appelSiteVerifie(requete)
  if (corps === null) return nonAutorise()
  const depot = obtenirDepotSite()
  if (!depot) {
    return NextResponse.json(
      { erreur: 'Base de données non configurée.' },
      { status: 503 },
    )
  }
  const donnees = parserJson<{ id?: unknown }>(corps)
  const id = typeof donnees?.id === 'string' ? donnees.id : ''
  if (!id) {
    return NextResponse.json(
      { erreur: 'Identifiant manquant.' },
      { status: 400 },
    )
  }
  await depot.supprimerAvis(id)
  return NextResponse.json({ ok: true })
}
