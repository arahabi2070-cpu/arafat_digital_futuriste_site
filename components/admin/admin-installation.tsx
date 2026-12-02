"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { KeyRound, Loader2, Lock, User } from "lucide-react"

/**
 * Formulaire d'installation de la clé d'administration — la page
 * unique de première définition (chemin aléatoire, usage unique :
 * dès qu'une empreinte existe en base, la page répond 404).
 *
 * Sa forme est délibérément celle d'un formulaire de CONNEXION
 * (identifiant + mot de passe, champs nommés username/password,
 * autocomplete standard) : c'est la seule forme que le service
 * d'identifiants du propriétaire sait remplir depuis son coffre
 * sécurisé. Le serveur ne reçoit la clé qu'une fois, n'en conserve
 * que l'empreinte SHA-256, et ouvre la session d'administration.
 */
export function AdminInstallation() {
  const router = useRouter()
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      const res = await fetch("/api/admin/installation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) {
        setError(data?.error || "Installation impossible")
        return
      }
      router.push("/admin")
      router.refresh()
    } catch {
      setError("Une erreur est survenue")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-sm">
        <div className="mx-auto mb-6 inline-flex h-14 w-14 items-center justify-center rounded-2xl brand-gradient text-white">
          <KeyRound className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="text-center font-display text-2xl font-bold text-foreground">
          Installation du site
        </h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          Première définition de la clé d&apos;administration. Choisissez
          la clé une bonne fois : elle protégera l&apos;administration,
          et cette page disparaîtra dès qu&apos;elle sera définie.
        </p>

        <form onSubmit={handleSubmit} method="post" className="mt-6 flex flex-col gap-4">
          <div>
            <label htmlFor="install-username" className="mb-1.5 block text-sm font-medium text-foreground">
              Identifiant
            </label>
            <div className="relative">
              <User
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                id="install-username"
                type="text"
                name="username"
                autoComplete="username"
                value="admin"
                readOnly
                className="w-full rounded-lg border border-input bg-muted py-2.5 pl-10 pr-3 text-sm text-muted-foreground outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="install-password" className="mb-1.5 block text-sm font-medium text-foreground">
              Mot de passe
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                id="install-password"
                type="password"
                name="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••••••"
                className="w-full rounded-lg border border-input bg-background py-2.5 pl-10 pr-3 text-sm text-foreground outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/30"
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}

          <Button type="submit" disabled={loading || !password} className="w-full justify-center">
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Installation…
              </>
            ) : (
              "Définir la clé d'administration"
            )}
          </Button>
        </form>
      </div>
    </div>
  )
}
