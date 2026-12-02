import { notFound } from "next/navigation"
import { lireCleAdmin } from "@/lib/cle-admin"
import { AdminInstallation } from "@/components/admin/admin-installation"

/**
 * Page d'installation unique de la clé d'administration —
 * chemin aléatoire (16 caractères hexadécimaux), connu du seul
 * propriétaire. Tant qu'aucune empreinte `cle_admin` n'existe en
 * base, elle affiche le formulaire de première définition (forme
 * d'un formulaire de connexion, rempli depuis son coffre
 * sécurisé). Dès que l'empreinte existe, la page répond 404 :
 * elle se verrouille définitivement après usage.
 */

export const metadata = {
  title: "ADF Hub — Installation",
  robots: { index: false, follow: false },
}

export const dynamic = "force-dynamic"

export default async function PageInstallation() {
  if (await lireCleAdmin()) notFound()
  return <AdminInstallation />
}
