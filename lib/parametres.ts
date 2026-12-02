/**
 * Paramètres serveur génériques — table `parametres`
 * (cle TEXT PRIMARY KEY, donnees JSONB).
 *
 * Petit stockage clé/valeur pour les réglages qui doivent vivre
 * en base plutôt qu'en variable d'environnement — premier usage :
 * l'empreinte de la clé d'administration (lib/cle-admin.ts),
 * définie depuis la page d'installation unique.
 *
 * Même patron paresseux que lib/avis-messages.ts : Postgres
 * (@neondatabase/serverless) dès que DATABASE_URL ou POSTGRES_URL
 * est présent, schéma créé au premier usage ; dépôt mémoire de
 * test derrière ADF_DEPOT_MEMOIRE=1 (preuves locales uniquement) ;
 * sans aucune base, les lectures renvoient null et les écritures
 * échouent — les consommateurs échouent alors en douceur, comme
 * partout sur ce site.
 */

import { neon, type NeonQueryFunction } from "@neondatabase/serverless"

type Sql = NeonQueryFunction<false, false>

let client: Sql | null = null
let schemaPret: Promise<void> | null = null

function postgresConfigure(): boolean {
  return Boolean(process.env.DATABASE_URL || process.env.POSTGRES_URL)
}

function sql(): Sql {
  if (!client) {
    const url = process.env.DATABASE_URL || process.env.POSTGRES_URL
    if (!url) {
      throw new Error(
        "Parametres : DATABASE_URL (ou POSTGRES_URL) absent de l'environnement."
      )
    }
    client = neon(url)
  }
  return client
}

async function pret(): Promise<Sql> {
  const s = sql()
  if (!schemaPret) {
    schemaPret = (async () => {
      await s`
        CREATE TABLE IF NOT EXISTS parametres (
          cle TEXT PRIMARY KEY,
          donnees JSONB NOT NULL
        )`
    })()
    schemaPret.catch(() => {
      schemaPret = null
    })
  }
  await schemaPret
  return s
}

/* ————— Repli mémoire (preuves locales uniquement) ————— */

const globalParametres = globalThis as unknown as {
  __adfParametresSite?: Map<string, unknown>
}

function memoire(): Map<string, unknown> {
  if (!globalParametres.__adfParametresSite) {
    globalParametres.__adfParametresSite = new Map()
  }
  return globalParametres.__adfParametresSite
}

function memoireActive(): boolean {
  return process.env.ADF_DEPOT_MEMOIRE === "1"
}

/* ————— API ————— */

/** La valeur JSON stockée sous `cle`, ou null si absente. */
export async function lireParametre<T>(cle: string): Promise<T | null> {
  if (postgresConfigure()) {
    const s = await pret()
    const lignes = (await s`
      SELECT donnees FROM parametres WHERE cle = ${cle}`) as {
      donnees: T
    }[]
    return lignes[0] ? lignes[0].donnees : null
  }
  if (memoireActive()) {
    const valeur = memoire().get(cle)
    return valeur === undefined ? null : (valeur as T)
  }
  return null
}

/** Écrit (crée ou remplace) la valeur JSON stockée sous `cle`. */
export async function ecrireParametre(
  cle: string,
  donnees: unknown
): Promise<void> {
  if (postgresConfigure()) {
    const s = await pret()
    await s`
      INSERT INTO parametres (cle, donnees)
      VALUES (${cle}, ${JSON.stringify(donnees)}::jsonb)
      ON CONFLICT (cle) DO UPDATE SET donnees = EXCLUDED.donnees`
    return
  }
  if (memoireActive()) {
    memoire().set(cle, donnees)
    return
  }
  throw new Error("Parametres : aucune base du site n'est configurée.")
}
