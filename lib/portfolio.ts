import { put, list, del } from "@vercel/blob"

export type PortfolioCategory = "logo" | "affiche" | "carte" | "video" | "ebook" | "autre"

export type PortfolioItem = {
  id: string
  title: string
  description: string
  category: PortfolioCategory
  projectName?: string
  imageUrl: string
  imagePathname: string
  fileName?: string
  mimeType?: string
  fileSize?: number
  createdAt: string
  updatedAt?: string
}

export type UploadedBlob = {
  url: string
  pathname: string
  contentType?: string
  size?: number
  fileName?: string
}

const INDEX_PATH = "portfolio/index.json"
const FILE_PREFIX = "portfolio/files/"

export async function getPortfolioItems(): Promise<PortfolioItem[]> {
  try {
    const { blobs } = await list({ prefix: INDEX_PATH, limit: 1 })
    const indexBlob = blobs.find((b) => b.pathname === INDEX_PATH)
    if (!indexBlob) return []
    const res = await fetch(indexBlob.url, { cache: "no-store" })
    if (!res.ok) return []
    const data = (await res.json()) as PortfolioItem[]
    return Array.isArray(data)
      ? data.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      : []
  } catch (error) {
    console.error("[portfolio] read error:", error)
    return []
  }
}

async function saveIndex(items: PortfolioItem[]) {
  await put(INDEX_PATH, JSON.stringify(items, null, 2), {
    access: "public",
    contentType: "application/json",
    allowOverwrite: true,
  })
}

function safeExtension(fileName: string) {
  const ext = fileName.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "")
  return ext ? `.${ext.slice(0, 12)}` : ""
}

function itemFromBlob(input: {
  id: string
  title: string
  description: string
  category: PortfolioCategory
  projectName?: string
  blob: UploadedBlob
  now: string
}): PortfolioItem {
  return {
    id: input.id,
    title: input.title,
    description: input.description,
    category: input.category,
    projectName: input.projectName?.trim() || undefined,
    imageUrl: input.blob.url,
    imagePathname: input.blob.pathname,
    fileName: input.blob.fileName,
    mimeType: input.blob.contentType || "application/octet-stream",
    fileSize: input.blob.size,
    createdAt: input.now,
    updatedAt: input.now,
  }
}

export async function addPortfolioItem(input: {
  title: string
  description: string
  category: PortfolioCategory
  projectName?: string
  file: File
}) {
  const id = crypto.randomUUID()
  const pathname = `${FILE_PREFIX}${id}${safeExtension(input.file.name)}`
  const blob = await put(pathname, input.file, {
    access: "public",
    contentType: input.file.type || "application/octet-stream",
  })
  return addPortfolioItemFromBlob({
    title: input.title,
    description: input.description,
    category: input.category,
    projectName: input.projectName,
    blob: { url: blob.url, pathname: blob.pathname, contentType: input.file.type, size: input.file.size, fileName: input.file.name },
  })
}

export async function addPortfolioItemFromBlob(input: {
  title: string
  description: string
  category: PortfolioCategory
  projectName?: string
  blob: UploadedBlob
}) {
  const item = itemFromBlob({ ...input, id: crypto.randomUUID(), now: new Date().toISOString() })
  const items = await getPortfolioItems()
  await saveIndex([item, ...items])
  return item
}

export async function updatePortfolioItem(id: string, input: {
  title: string
  description: string
  category: PortfolioCategory
  projectName?: string
  file?: File
}) {
  const items = await getPortfolioItems()
  const current = items.find((item) => item.id === id)
  if (!current) throw new Error("Réalisation introuvable")
  let next = current
  if (input.file) {
    const pathname = `${FILE_PREFIX}${id}-${crypto.randomUUID()}${safeExtension(input.file.name)}`
    const blob = await put(pathname, input.file, { access: "public", contentType: input.file.type || "application/octet-stream" })
    next = await replacePortfolioBlob(current, { url: blob.url, pathname: blob.pathname, contentType: input.file.type, size: input.file.size, fileName: input.file.name })
  }
  next = { ...next, title: input.title, description: input.description, category: input.category, projectName: input.projectName?.trim() || undefined, updatedAt: new Date().toISOString() }
  await saveIndex(items.map((item) => item.id === id ? next : item))
  return next
}

export async function updatePortfolioItemFromBlob(id: string, input: {
  title: string
  description: string
  category: PortfolioCategory
  projectName?: string
  blob?: UploadedBlob
}) {
  const items = await getPortfolioItems()
  const current = items.find((item) => item.id === id)
  if (!current) throw new Error("Réalisation introuvable")
  let next = input.blob ? await replacePortfolioBlob(current, input.blob) : current
  next = { ...next, title: input.title, description: input.description, category: input.category, projectName: input.projectName?.trim() || undefined, updatedAt: new Date().toISOString() }
  await saveIndex(items.map((item) => item.id === id ? next : item))
  return next
}

async function replacePortfolioBlob(current: PortfolioItem, blob: UploadedBlob) {
  try { await del(current.imageUrl) } catch (error) { console.error("[portfolio] old file delete error:", error) }
  return { ...current, imageUrl: blob.url, imagePathname: blob.pathname, fileName: blob.fileName, mimeType: blob.contentType || "application/octet-stream", fileSize: blob.size }
}

export async function deletePortfolioItem(id: string) {
  const items = await getPortfolioItems()
  const target = items.find((item) => item.id === id)
  if (!target) return
  try { await del(target.imageUrl) } catch (error) { console.error("[portfolio] file delete error:", error) }
  await saveIndex(items.filter((item) => item.id !== id))
}

export const PORTFOLIO_FILE_PREFIX = FILE_PREFIX
export const PORTFOLIO_MAX_FILE_SIZE = 25 * 1024 * 1024

/* --- Liste blanche d'upload (audit 24 déc. 2026) : image et vidéo --- */

export const PORTFOLIO_TYPES_AUTORISES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
  "video/mp4",
  "video/webm",
  "video/quicktime",
] as const

const EXTENSIONS_AUTORISEES = new Set([
  "jpg", "jpeg", "png", "webp", "avif", "gif", "mp4", "webm", "mov",
])

export function extensionAutorisee(nom: string): boolean {
  const ext = nom.split(".").pop()?.toLowerCase() ?? ""
  return EXTENSIONS_AUTORISEES.has(ext)
}

export function typeDeclareAutorise(type: string): boolean {
  return (PORTFOLIO_TYPES_AUTORISES as readonly string[]).includes(
    type.toLowerCase().split(";")[0].trim(),
  )
}

/**
 * Type réel d'après les octets de tête, jamais d'après le nom ni le
 * type déclaré : JPEG, PNG, WebP, AVIF, GIF, MP4, WebM, QuickTime.
 */
export function typeReelAutorise(octets: Uint8Array): boolean {
  const hex = [...octets.slice(0, 16)]
    .map((o) => o.toString(16).padStart(2, "0"))
    .join("")
  const texte = String.fromCharCode(...octets.slice(0, 16))
  if (hex.startsWith("ffd8ff")) return true
  if (hex.startsWith("89504e47")) return true
  if (texte.startsWith("GIF8")) return true
  if (texte.startsWith("RIFF") && texte.slice(8, 12) === "WEBP") return true
  if (hex.startsWith("1a45dfa3")) return true
  if (texte.slice(4, 8) === "ftyp") {
    const marque = texte.slice(8, 12)
    return ["avif", "avis", "isom", "iso2", "mp41", "mp42", "avc1", "qt  ", "M4V "].includes(marque)
  }
  return false
}
