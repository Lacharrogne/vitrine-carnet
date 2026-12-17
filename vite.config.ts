import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

import { CARNETS, PRICING } from './src/config'
import { FAQ_ITEMS } from './src/data/faq'

const SITE_URL = 'https://lescarnets.app/'

/** « 3,99 € » → « 3.99 » (format attendu par schema.org). */
function toSchemaPrice(price: string): string {
  return price.replace(/[^\d,]/g, '').replace(',', '.')
}

/**
 * Données structurées (JSON-LD) pour les moteurs de recherche, générées au
 * build à partir des mêmes sources que la page : la FAQ (`src/data/faq.ts`)
 * et les prix (`src/config.ts`). Rien à recopier à la main.
 */
function structuredData(): Plugin {
  const graph = [
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}#organisation`,
      name: 'Les Carnets',
      url: SITE_URL,
      logo: `${SITE_URL}logo.png`,
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}#site`,
      name: 'Les Carnets',
      url: SITE_URL,
      inLanguage: 'fr-FR',
      publisher: { '@id': `${SITE_URL}#organisation` },
    },
    ...CARNETS.filter((carnet) => carnet.url).map((carnet) => ({
      '@type': 'WebApplication',
      name: carnet.name,
      url: carnet.url,
      applicationCategory: 'LifestyleApplication',
      operatingSystem: 'Web',
      inLanguage: 'fr-FR',
      publisher: { '@id': `${SITE_URL}#organisation` },
      offers: {
        '@type': 'Offer',
        price: toSchemaPrice(PRICING.single.priceMonthly),
        priceCurrency: 'EUR',
      },
    })),
    {
      '@type': 'FAQPage',
      mainEntity: FAQ_ITEMS.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: { '@type': 'Answer', text: item.answer },
      })),
    },
  ]
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')

  return {
    name: 'les-carnets-structured-data',
    transformIndexHtml: () => [
      { tag: 'script', attrs: { type: 'application/ld+json' }, children: json, injectTo: 'head' },
    ],
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), structuredData()],
})
