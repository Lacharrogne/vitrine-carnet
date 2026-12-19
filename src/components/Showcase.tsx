import BrowserFrame from './BrowserFrame'
import SectionHeader from './SectionHeader'

const SHOTS = [
  {
    src: '/shot-recettes.webp',
    alt: 'Aperçu du Carnet de recettes',
    url: 'recettes.lescarnets.app',
    name: 'Carnet de recettes',
    tagline: 'Les recettes, le planning de la semaine et la liste de courses.',
    accent: 'text-terracotta-deep',
  },
  {
    src: '/shot-budget.webp',
    alt: 'Aperçu du Carnet de budget',
    url: 'budget.lescarnets.app',
    name: 'Carnet de budget',
    tagline: 'Le tableau de bord : soldes, budgets du mois et objectifs d’épargne.',
    accent: 'text-sage-deep',
  },
  {
    src: '/shot-sport.webp',
    alt: 'Aperçu du Carnet de sport',
    url: 'sport.lescarnets.app',
    name: 'Carnet de sport',
    tagline: 'Le journal des séances, les records et la progression semaine après semaine.',
    accent: 'text-azure-deep',
  },
]

export default function Showcase() {
  return (
    <section id="apercu" className="scroll-mt-20">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
        <SectionHeader
          centered
          eyebrow="Un aperçu"
          title="À quoi ça ressemble"
          subtitle="Des captures des carnets, tels que vous les verrez en ouvrant votre compte."
        />

        <div className="mx-auto mt-9 max-w-4xl space-y-12">
          {SHOTS.map((shot) => (
            <figure key={shot.src} className="flex flex-col">
              <BrowserFrame
                src={shot.src}
                srcSet={`${shot.src.replace('.webp', '-480.webp')} 480w, ${shot.src.replace('.webp', '-960.webp')} 960w, ${shot.src} 1440w`}
                sizes="(max-width: 960px) 100vw, 896px"
                alt={shot.alt}
                url={shot.url}
                className="transition duration-300 hover:-translate-y-1 hover:shadow-lift"
              />

              <figcaption className="mt-4 px-1">
                <p className={`font-display text-lg font-bold ${shot.accent}`}>
                  {shot.name}
                </p>
                <p className="mt-1 text-sm leading-6 text-cacao/80">
                  {shot.tagline}
                </p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}
