/**
 * Clé d'administration définie en base — l'empreinte `cle_admin`.
 *
 * POURQUOI : la clé vit habituellement dans la variable
 * d'environnement ADMIN_API_KEY, mais la poser dans Vercel exige
 * de la taper dans un champ de réglage — ce que ni le coffre
 * sécurisé du propriétaire (il ne remplit que les formulaires de
 * connexion) ni le navigateur distant ne permettent proprement.
 * La page d'installation unique (chemin aléatoire, voir
 * app/api/admin/installation) offre donc un formulaire de type
 * connexion, rempli depuis le coffre ; le serveur ne conserve
 * que l'EMPREINTE SHA-256 de la clé, dans la table `parametres`
 * (lib/parametres.ts). La clé brute ne séjourne jamais en base.
 *
 * RÈGLE DE PRÉCÉDENCE (lib/admin-auth.ts) : dès que l'empreinte
 * existe, ELLE FAIT FOI pour la connexion, la session et le pont
 * inter-applications ; la variable d'environnement est ignorée.
 * Sans empreinte, le comportement historique est inchangé.
 * Dispositif jumeau de celui de la boutique (même conception) :
 * la même clé définie des deux côtés donne la même empreinte,
 * et le pont console ↔ site reste cohérent.
 */

import { ecrireParametre, lireParametre } from "./parametres"

export interface CleAdmin {
  /** SHA-256 hexadécimal de la clé d'administration. */
  empreinte: string
  /** Date de définition (ISO). */
  definieLe: string
}

const CLE_PARAMETRE = "cle_admin"
const CACHE_MS = 30_000

/**
 * Le cache vit sur globalThis, comme les dépôts du site : pages
 * et routes API sont compilées en paquets séparés par Next.js —
 * un cache de module laisserait l'administration voir une
 * empreinte « absente » jusqu'à 30 s après l'installation faite
 * par la route API.
 */
const globalCleAdmin = globalThis as unknown as {
  __adfCacheCleAdminSite?: { valeur: CleAdmin | null; expireLe: number } | null
}

/**
 * L'empreinte enregistrée, ou null. Cache mémoire court (30 s),
 * invalidé immédiatement par definirCleAdmin dans ce processus.
 * Une lecture en échec (base injoignable ou absente) renvoie
 * null sans être mise en cache : l'authentification retombe
 * alors sur la variable d'environnement, comme avant.
 */
export async function lireCleAdmin(): Promise<CleAdmin | null> {
  const cache = globalCleAdmin.__adfCacheCleAdminSite
  if (cache && Date.now() < cache.expireLe) return cache.valeur
  let valeur: CleAdmin | null
  try {
    valeur = await lireParametre<CleAdmin>(CLE_PARAMETRE)
  } catch {
    return null
  }
  globalCleAdmin.__adfCacheCleAdminSite = {
    valeur,
    expireLe: Date.now() + CACHE_MS,
  }
  return valeur
}

/** La seule empreinte (SHA-256 hex), ou null si non définie. */
export async function empreinteCleAdmin(): Promise<string | null> {
  return (await lireCleAdmin())?.empreinte ?? null
}

/** Enregistre l'empreinte d'une clé fraîchement définie. */
export async function definirCleAdmin(empreinte: string): Promise<void> {
  const valeur: CleAdmin = {
    empreinte,
    definieLe: new Date().toISOString(),
  }
  await ecrireParametre(CLE_PARAMETRE, valeur)
  globalCleAdmin.__adfCacheCleAdminSite = {
    valeur,
    expireLe: Date.now() + CACHE_MS,
  }
}

/** SHA-256 hexadécimal d'un texte (la clé, telle quelle — aucun trim). */
export async function hacherCle(cle: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(cle)
  )
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
}

/** Comparaison à temps quasi constant de deux chaînes. */
export function egalTempsConstant(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let ecart = 0
  for (let i = 0; i < a.length; i++) {
    ecart |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return ecart === 0
}
