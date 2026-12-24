import { withSentryConfig } from '@sentry/nextjs/config'

/** @type {import('next').NextConfig} */
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.public.blob.vercel-storage.com https://adf-store.vercel.app",
  "font-src 'self' data:",
  "connect-src 'self' https://va.vercel-scripts.com https://vitals.vercel-insights.com https://*.public.blob.vercel-storage.com https://blob.vercel-storage.com https://o4512655140388864.ingest.de.sentry.io",
  "media-src 'self' blob: https://*.public.blob.vercel-storage.com",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  "upgrade-insecure-requests",
].join('; ')

const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
        ],
      },
    ]
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  // La langue est gérée côté client (LanguageProvider, localStorage).
  // Ces redirections empêchent toute 404 sur les URL /en et /fr :
  // /en (et /en/...) atterrit sur la même page avec ?lang=en, que le
  // provider lit au chargement pour afficher directement l'anglais.
  async redirects() {
    return [
      { source: '/en', destination: '/?lang=en', permanent: false },
      { source: '/en/:path*', destination: '/:path*?lang=en', permanent: false },
      { source: '/fr', destination: '/?lang=fr', permanent: false },
      { source: '/fr/:path*', destination: '/:path*?lang=fr', permanent: false },
    ]
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.public.blob.vercel-storage.com',
      },
    ],
    formats: ['image/avif', 'image/webp'],
  },
}

export default withSentryConfig(nextConfig, {
  org: 'adf-rf',
  project: 'adf',
  silent: !process.env.CI,
  authToken: process.env.SENTRY_AUTH_TOKEN,
})
