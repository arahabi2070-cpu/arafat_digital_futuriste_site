'use client'

import Link from 'next/link'
import Image from 'next/image'
import { MapPin, Phone, MessageCircle } from 'lucide-react'
import { useLanguage } from '@/components/language-provider'
import { CONTACT, waLink } from '@/lib/i18n'

export function SiteFooter() {
  const { t } = useLanguage()

  return (
    <footer className="bg-white">
      <div className="brand-gradient px-4 py-3 text-center text-sm font-bold text-white sm:px-6">
        ADF, Arafat Digital Futuriste, Garoua, Cameroun
        <span className="mx-2" aria-hidden>|</span>
        WhatsApp / Appels : {CONTACT.phoneDisplay}
      </div>
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2.5">
            <Image src="/adf-logo.svg" alt="ADF Arafat Digital Futuriste" width={48} height={48} className="size-12 object-contain" unoptimized />
            <div>
              <p className="brand-text-gradient font-display text-lg font-bold leading-none">ADF</p>
              <p className="text-xs text-muted-foreground">Arafat Digital Futuriste</p>
            </div>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">{t.footer.tagline}</p>
          <p className="mt-3 text-xs font-medium text-foreground">{CONTACT.company} · {CONTACT.category}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t.footer.basedLine}</p>
          <a href={CONTACT.googleProfileUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-xs text-primary hover:underline">{t.footer.googleLink}</a>
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold">{t.footer.services}</h3>
          <ul className="mt-4 flex flex-col gap-2.5 text-sm text-muted-foreground">
            <li><Link href="/services" className="hover:text-primary">{t.services.logo.name}</Link></li>
            <li><Link href="/services" className="hover:text-primary">{t.services.social.name}</Link></li>
            <li><Link href="/services" className="hover:text-primary">{t.services.video.name}</Link></li>
            <li><Link href="/services" className="hover:text-primary">{t.services.web.name}</Link></li>
            <li><Link href="/formation" className="hover:text-primary">{t.nav.training}</Link></li>
            <li><Link href="/#boutique" className="hover:text-primary">{t.nav.shop}</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold">{t.footer.contact}</h3>
          <ul className="mt-4 flex flex-col gap-3 text-sm text-muted-foreground">
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              {CONTACT.city}
            </li>
            <li>
              <a href={`tel:${CONTACT.phoneRaw}`} className="flex items-center gap-2 hover:text-primary">
                <Phone className="size-4 shrink-0 text-primary" aria-hidden="true" />
                {CONTACT.phoneDisplay}
              </a>
            </li>
            <li>
              <a href={waLink('Bonjour ADF !')} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-primary">
                <MessageCircle className="size-4 shrink-0 text-primary" aria-hidden="true" />
                WhatsApp
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="brand-gradient">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 pt-5 pb-24 text-xs font-semibold text-white sm:flex-row sm:px-6 sm:pb-5">
          <p>© {new Date().getFullYear()} {CONTACT.company}. {t.footer.rights}</p>
          <Link href="/mentions-legales" className="hover:underline">{t.footer.legal}</Link>
        </div>
      </div>
    </footer>
  )
}
