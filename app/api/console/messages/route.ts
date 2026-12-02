/**
 * Messages de contact pour la console indépendante (§28) : GET =
 * tous les messages, récents d'abord, + compteur de non-lus ;
 * PATCH = { id, lu } marquer lu / non lu ; DELETE = suppression
 * { id }. Mêmes règles que l'administration historique du site.
 * Appels signés (SECRET_CONSOLE_SITE). Sans base, GET répond
 * { baseConfiguree: false, messages: [], nonLus: 0 }.
 */
import { NextResponse } from 'next/server'
import { obtenirDepotSite } from '@/lib/avis-messages'
import { appelSiteVerifie, nonAutorise } from '@/lib/console-api'
import { parserJson } from '@/lib/signature-console'

export async function GET(requete: Request) {
  const corps = await appelSiteVerifie(requete)
  if (corps === null) return nonAutorise()
  const depot = obtenirDepotSite()
  if (!depot) {
    return NextResponse.json({
      baseConfiguree: false,
      messages: [],
      nonLus: 0,
    })
  }
  try {
    const messages = await depot.listerMessages()
    return NextResponse.json({
      baseConfiguree: true,
      messages,
      nonLus: messages.filter((m) => !m.lu).length,
    })
  } catch (erreur) {
    console.error('[console/messages] lecture impossible :', erreur)
    return NextResponse.json({
      baseConfiguree: true,
      messages: [],
      nonLus: 0,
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
  const donnees = parserJson<{ id?: unknown; lu?: unknown }>(corps)
  const id = typeof donnees?.id === 'string' ? donnees.id : ''
  if (!id || typeof donnees?.lu !== 'boolean') {
    return NextResponse.json(
      { erreur: 'Champs « id » et « lu » (booléen) requis.' },
      { status: 400 },
    )
  }
  await depot.definirLuMessage(id, donnees.lu)
  return NextResponse.json({ ok: true, lu: donnees.lu })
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
  await depot.supprimerMessage(id)
  return NextResponse.json({ ok: true })
}
