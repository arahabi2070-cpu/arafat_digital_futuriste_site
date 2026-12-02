import { cookies } from "next/headers"
import {
  egalTempsConstant,
  empreinteCleAdmin,
  hacherCle,
} from "./cle-admin"

const COOKIE_NAME = "adf_admin"

/**
 * Deux sources possibles pour la clé d'administration, avec une
 * précédence nette :
 *
 * 1. L'EMPREINTE EN BASE (lib/cle-admin.ts) — dès que le
 *    propriétaire a défini sa clé depuis la page d'installation
 *    unique, seule l'empreinte SHA-256 est conservée (table
 *    `parametres`) et ELLE FAIT FOI : la connexion compare le
 *    SHA-256 de la clé tapée à l'empreinte, la session en
 *    dérive, et le pont inter-applications accepte l'empreinte
 *    comme jeton. La variable d'environnement est ignorée.
 * 2. LA VARIABLE D'ENVIRONNEMENT ADMIN_API_KEY — le patron
 *    historique, inchangé tant qu'aucune empreinte n'existe.
 *    Elle ne vit que côté serveur et n'est jamais envoyée au
 *    client.
 *
 * Dans les deux cas, la session est un cookie httpOnly portant
 * un SHA-256 dérivé du secret serveur : la clé brute ne
 * séjourne jamais dans le navigateur.
 */
function getAdminKey(): string | undefined {
  return process.env.ADMIN_API_KEY
}

/**
 * L'administration est configurée dès qu'une empreinte existe
 * en base, ou que la variable d'environnement est définie.
 */
export async function adminKeyConfigured(): Promise<boolean> {
  if (await empreinteCleAdmin()) return true
  return Boolean(getAdminKey())
}

/** Comparaison historique à la variable d'environnement. */
function verifyEnvKey(submitted: string): boolean {
  const key = getAdminKey()
  if (!key) return false
  if (submitted.length !== key.length) return false
  let mismatch = 0
  for (let i = 0; i < key.length; i++) {
    mismatch |= key.charCodeAt(i) ^ submitted.charCodeAt(i)
  }
  return mismatch === 0
}

/**
 * Vérifie une clé tapée à la connexion : contre l'empreinte en
 * base si elle existe (elle fait foi), sinon contre la variable
 * d'environnement. Comparaison à temps quasi constant.
 */
export async function verifyAdminKey(submitted: string): Promise<boolean> {
  const empreinte = await empreinteCleAdmin()
  if (empreinte) {
    return egalTempsConstant(await hacherCle(submitted), empreinte)
  }
  return verifyEnvKey(submitted)
}

/**
 * Vérifie un jeton du pont inter-applications (en-tête
 * « x-admin-key », route /api/compteurs et appels vers la
 * boutique) : si l'empreinte existe, le jeton attendu EST
 * l'empreinte (c'est elle que la console présente) ; sinon, le
 * jeton est la clé brute, comparée à la variable
 * d'environnement comme historiquement.
 */
export async function clePontValide(jeton: string): Promise<boolean> {
  const empreinte = await empreinteCleAdmin()
  if (empreinte) return egalTempsConstant(jeton, empreinte)
  return verifyEnvKey(jeton)
}

/**
 * A signed-ish session token. We store a hash of the admin
 * secret in an httpOnly cookie so the raw key never persists
 * in the browser.
 */
async function sessionToken(): Promise<string> {
  const empreinte = await empreinteCleAdmin()
  const entree = empreinte
    ? `adf-session-fp:${empreinte}`
    : `adf-session:${getAdminKey() || ""}`
  const encoder = new TextEncoder()
  const data = encoder.encode(entree)
  const digest = await crypto.subtle.digest("SHA-256", data)
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
}

export async function createAdminSession(): Promise<void> {
  const token = await sessionToken()
  const store = await cookies()
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8, // 8 hours
  })
}

export async function destroyAdminSession(): Promise<void> {
  const store = await cookies()
  store.delete(COOKIE_NAME)
}

export async function isAdminAuthenticated(): Promise<boolean> {
  if (!(await adminKeyConfigured())) return false
  const store = await cookies()
  const cookie = store.get(COOKIE_NAME)?.value
  if (!cookie) return false
  const expected = await sessionToken()
  return cookie === expected
}
