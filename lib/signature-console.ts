/**
 * Signature des appels inter-services de la console (ARCHITECTURE
 * §28) — le SEUL mode d'authentification des routes /api/console/*
 * de la boutique et du site, et du point d'entrée push
 * /api/push/notifier.
 *
 * Schéma, identique des deux côtés :
 *   en-têtes  x-adf-ts  : horodatage en millisecondes
 *             x-adf-sig : HMAC-SHA256(secret, chaîne) en hexadécimal
 *   chaîne    méthode + "\n" + chemin + "\n" + ts + "\n" + sha256(corps)
 *   (méthode en majuscules, chemin = pathname seul, sans requête ;
 *   corps = le corps brut exact, chaîne vide s'il n'y en a pas.)
 *
 * Fenêtre de validité : 60 secondes autour de l'horloge du serveur
 * — un appel rejoué après coup est refusé (anti-rejeu). La
 * comparaison de la signature se fait en temps constant. Un secret
 * absent côté serveur ferme la route (401), jamais l'inverse.
 *
 * Secrets DISTINCTS par paire de services (jamais partagés) :
 * SECRET_CONSOLE_BOUTIQUE (console ↔ boutique), SECRET_CONSOLE_SITE
 * (console ↔ site), SECRET_SITE_BOUTIQUE (site ↔ boutique, push).
 */

import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

/** Fenêtre de validité d'une signature, en millisecondes. */
export const FENETRE_SIGNATURE_MS = 60_000

/** SHA-256 hexadécimal d'un texte (corps brut de la requête). */
export function sha256Hex(texte: string): string {
  return createHash('sha256').update(texte, 'utf8').digest('hex')
}

/** La chaîne canonique signée — voir l'en-tête du module. */
export function chaineASigner(
  methode: string,
  chemin: string,
  ts: string,
  corps: string,
): string {
  return `${methode.toUpperCase()}\n${chemin}\n${ts}\n${sha256Hex(corps)}`
}

/** Signature HMAC-SHA256 (hexadécimal) d'une requête. */
export function signerRequete(
  secret: string,
  methode: string,
  chemin: string,
  ts: string,
  corps: string,
): string {
  return createHmac('sha256', secret)
    .update(chaineASigner(methode, chemin, ts, corps), 'utf8')
    .digest('hex')
}

/** En-têtes de signature pour un appel sortant (côté appelant). */
export function entetesSignature(
  secret: string,
  methode: string,
  chemin: string,
  corps: string,
): { 'x-adf-ts': string; 'x-adf-sig': string } {
  const ts = String(Date.now())
  return {
    'x-adf-ts': ts,
    'x-adf-sig': signerRequete(secret, methode, chemin, ts, corps),
  }
}

/**
 * Vérifie la signature d'une requête entrante. `chemin` est le
 * pathname attendu (celui de la route) ; `corps` le corps brut,
 * lu AVANT tout parsing. Renvoie false sans jamais lever : secret
 * absent, en-têtes manquants, horodatage hors fenêtre ou signature
 * différente — la route répond alors 401, sans détail.
 */
export function signatureValide(
  secret: string | undefined,
  methode: string,
  chemin: string,
  ts: string | null,
  sig: string | null,
  corps: string,
): boolean {
  if (!secret || !ts || !sig) return false
  const horodatage = Number(ts)
  if (!Number.isFinite(horodatage)) return false
  if (Math.abs(Date.now() - horodatage) > FENETRE_SIGNATURE_MS) return false
  const attendue = signerRequete(secret, methode, chemin, ts, corps)
  const a = Buffer.from(attendue, 'utf8')
  const b = Buffer.from(sig, 'utf8')
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

/**
 * Lit le corps brut d'une requête et vérifie sa signature.
 * Renvoie le corps si la signature est valide, null sinon — la
 * route appelante répond 401 dans ce cas, sans autre détail.
 */
export async function corpsVerifie(
  requete: Request,
  secret: string | undefined,
  chemin: string,
): Promise<string | null> {
  const corps = await requete.text().catch(() => '')
  const ok = signatureValide(
    secret,
    requete.method,
    chemin,
    requete.headers.get('x-adf-ts'),
    requete.headers.get('x-adf-sig'),
    corps,
  )
  return ok ? corps : null
}

/** Parse un corps JSON déjà lu (et vérifié) ; null si invalide. */
export function parserJson<T>(corps: string): T | null {
  if (!corps) return null
  try {
    return JSON.parse(corps) as T
  } catch {
    return null
  }
}
