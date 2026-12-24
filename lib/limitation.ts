/**
 * Limitation simple des envois publics (avis services, messages de
 * contact) — protection anti-abus de premier niveau.
 *
 * Implémentation volontairement simple : compteurs EN MÉMOIRE, par
 * processus serveur (même patron que la boutique ADF Store). Sur un
 * hébergement multi-instances, chaque instance compte de son côté :
 * la borne réelle est un multiple de la borne affichée. C'est assumé
 * et documenté (README, « Avis et messages ») — une limite distribuée
 * ne se justifiera que si l'abus devient réel.
 */

const globalLimites = globalThis as unknown as {
  __adfLimitesEnvois?: Map<string, { debut: number; nombre: number }>
}

/**
 * Renvoie true si l'envoi est autorisé (et le comptabilise), false si
 * la clé a déjà consommé `max` envois dans la fenêtre.
 */
export function envoiAutorise(
  cle: string,
  max = 5,
  fenetreMs = 60 * 60 * 1000,
): boolean {
  if (!globalLimites.__adfLimitesEnvois) {
    globalLimites.__adfLimitesEnvois = new Map()
  }
  const carte = globalLimites.__adfLimitesEnvois
  const maintenant = Date.now()
  const entree = carte.get(cle)
  if (!entree || maintenant - entree.debut > fenetreMs) {
    carte.set(cle, { debut: maintenant, nombre: 1 })
    return true
  }
  if (entree.nombre >= max) return false
  entree.nombre += 1
  return true
}

/** Adresse IP du visiteur : premier élément de `x-forwarded-for`. */
export function ipDepuisRequete(requete: Request): string {
  const transfere = requete.headers.get('x-forwarded-for')
  if (transfere) {
    const premier = transfere.split(',')[0]?.trim()
    if (premier) return premier
  }
  return requete.headers.get('x-real-ip')?.trim() || 'inconnue'
}

/* --- Limitation des échecs de connexion admin (audit 24 déc. 2026) --- */

const globalEchecs = globalThis as unknown as {
  __adfEchecsConnexion?: Map<string, { debut: number; nombre: number }>
}

export const MAX_ECHECS_CONNEXION = 5
export const FENETRE_ECHECS_MS = 60 * 60 * 1000

function carteEchecs() {
  if (!globalEchecs.__adfEchecsConnexion) {
    globalEchecs.__adfEchecsConnexion = new Map()
  }
  return globalEchecs.__adfEchecsConnexion
}

function entreeEchecs(cle: string) {
  const carte = carteEchecs()
  const entree = carte.get(cle)
  if (entree && Date.now() - entree.debut > FENETRE_ECHECS_MS) {
    carte.delete(cle)
    return undefined
  }
  return entree
}

/** true si l'IP a atteint 5 échecs dans l'heure : connexion refusée. */
export function connexionBloquee(cle: string): {
  bloquee: boolean
  retryAfterSec: number
} {
  const entree = entreeEchecs(cle)
  if (!entree || entree.nombre < MAX_ECHECS_CONNEXION) {
    return { bloquee: false, retryAfterSec: 0 }
  }
  const reste = entree.debut + FENETRE_ECHECS_MS - Date.now()
  return { bloquee: true, retryAfterSec: Math.max(1, Math.ceil(reste / 1000)) }
}

/**
 * Comptabilise un échec et renvoie le délai progressif à appliquer
 * avant la réponse (0,5 s, 1 s, 2 s, 4 s, puis blocage à 5 échecs).
 */
export function enregistrerEchecConnexion(cle: string): {
  nombre: number
  delaiMs: number
  bloquee: boolean
  retryAfterSec: number
} {
  const carte = carteEchecs()
  const existante = entreeEchecs(cle)
  const entree = existante ?? { debut: Date.now(), nombre: 0 }
  entree.nombre += 1
  carte.set(cle, entree)
  const delaiMs = Math.min(500 * 2 ** (entree.nombre - 1), 4000)
  const etat = connexionBloquee(cle)
  return { nombre: entree.nombre, delaiMs, ...etat }
}

/** Connexion réussie : le compteur d'échecs de l'IP repart à zéro. */
export function reinitialiserEchecsConnexion(cle: string): void {
  carteEchecs().delete(cle)
}

export function attendre(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
