/**
 * Déclencheurs push du site vers la boutique (Phase 4 du plan
 * console ; signature §28 — voir le README, section « Console et
 * notifications »).
 *
 * Le site n'a pas d'infrastructure de notification : quand un
 * message de contact ou un avis service est enregistré ici, ce
 * module appelle le point d'entrée de la boutique,
 * POST {BOUTIQUE_URL}/api/push/notifier. La boutique envoie alors
 * la notification aux appareils abonnés du propriétaire — les
 * abonnements vivent sur l'origine de la CONSOLE indépendante, et
 * l'URL transmise est un chemin de la console (/admin/site/…),
 * résolu par la boutique contre son URL_CONSOLE.
 *
 * Authentification : SIGNATURE HMAC de l'appel avec le secret
 * DÉDIÉ à la paire site↔boutique (SECRET_SITE_BOUTIQUE) — ni la
 * clé d'administration, ni le secret de la console. Le site ne
 * connaît aucun autre secret inter-services. Sans le secret,
 * l'appel n'est tout simplement pas tenté.
 *
 * Échec doux, par construction : l'appel part en arrière-plan
 * (after de Next.js), sa réponse n'est pas attendue, et toute
 * erreur — boutique injoignable, secret absent — est absorbée en
 * silence. L'enregistrement du message ou de l'avis, lui, ne
 * dépend jamais de cet appel.
 */

import { after } from 'next/server'
import { URL_BOUTIQUE_PUBLIQUE } from './catalogue-boutique'
import { entetesSignature } from './signature-console'

export type TypeNotificationSite = 'avis' | 'messages'

export interface NotificationSite {
  type: TypeNotificationSite
  titre: string
  corps: string
  /** Écran de la CONSOLE à ouvrir au clic (chemin /admin/site/…). */
  url: string
}

const CHEMIN_NOTIFIER = '/api/push/notifier'

export function notifierBoutiquePush(notification: NotificationSite): void {
  const tache = (async () => {
    const secret = process.env.SECRET_SITE_BOUTIQUE
    if (!secret) return
    try {
      const corps = JSON.stringify(notification)
      await fetch(`${URL_BOUTIQUE_PUBLIQUE}${CHEMIN_NOTIFIER}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...entetesSignature(secret, 'POST', CHEMIN_NOTIFIER, corps),
        },
        body: corps,
        signal: AbortSignal.timeout(5000),
      })
    } catch {
      // La notification est un plus, jamais un prérequis :
      // l'échec est absorbé sans trace pour le visiteur.
    }
  })()
  try {
    after(tache)
  } catch {
    void tache
  }
}
