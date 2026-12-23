import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'ADF Arafat Digital Futuriste',
    short_name: 'ADF Arafat',
    description: 'Sites web, boutiques en ligne, communication promotionnelle, design graphique et vidéo pour écoles, entreprises, supermarchés et commerces à Garoua et au Cameroun.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#00ADF2',
    lang: 'fr',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/apple-icon.png', sizes: '1024x1024', type: 'image/png' },
    ],
  }
}
