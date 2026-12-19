import {
  Feather,
  HeartHandshake,
  LayoutGrid,
  Palette,
  ShieldCheck,
  Smartphone,
} from 'lucide-react'

import SectionHeader from './SectionHeader'

type Tone = 'terracotta' | 'honey' | 'sage' | 'azure'

const TONE_BG: Record<Tone, string> = {
  terracotta: 'bg-terracotta-soft',
  honey: 'bg-honey-soft',
  sage: 'bg-sage-soft',
  azure: 'bg-azure-soft',
}

type Feature = {
  icon: typeof Feather
  tone: Tone
  title: string
  description: string
}

const FEATURES: Feature[] = [
  {
    icon: Feather,
    tone: 'terracotta',
    title: 'Prise en main rapide',
    description:
      'Rien à paramétrer avant de commencer. Votre première recette, dépense ou séance est notée en moins d’une minute.',
  },
  {
    icon: HeartHandshake,
    tone: 'sage',
    title: 'Un ton qui ne juge pas',
    description:
      'Un budget dépassé ou une semaine sans sport, ça arrive. Le carnet vous le signale simplement, sans faire la morale.',
  },
  {
    icon: Palette,
    tone: 'honey',
    title: 'Agréable à ouvrir',
    description:
      'Des couleurs franches, Chloé la mascotte et quelques animations, qu’on peut couper dans les réglages si on préfère.',
  },
  {
    icon: LayoutGrid,
    tone: 'azure',
    title: 'Au même endroit',
    description:
      'Vos recettes, vos comptes et vos séances ne traînent plus dans cinq applis et deux tableurs.',
  },
  {
    icon: Smartphone,
    tone: 'terracotta',
    title: 'Fait pour le téléphone',
    description:
      'Ça s’ouvre dans le navigateur et ça s’ajoute à l’écran d’accueil si vous voulez. Ça marche aussi sur ordinateur.',
  },
  {
    icon: ShieldCheck,
    tone: 'sage',
    title: 'Vos données privées',
    description:
      'Pas de publicité et aucune revente. Vos données servent à faire marcher votre carnet, et à rien d’autre.',
  },
]

export default function Features() {
  return (
    <section id="fonctionnalites" className="scroll-mt-20">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
        <SectionHeader
          centered
          eyebrow="Pourquoi Les Carnets"
          title="Ce que les carnets ont en commun"
          subtitle="Recettes, budget ou sport, on y retrouve les mêmes principes."
        />

        <div className="mt-9 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon

            return (
              <div
                key={feature.title}
                className="flex flex-col gap-3 rounded-card bg-card p-6 shadow-soft ring-1 ring-bark transition duration-300 hover:-translate-y-1 hover:shadow-card"
              >
                <span
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl ${TONE_BG[feature.tone]}`}
                >
                  <Icon className="h-5 w-5 text-espresso" />
                </span>

                <h3 className="font-display text-lg font-bold leading-snug text-espresso">
                  {feature.title}
                </h3>

                <p className="text-sm leading-6 text-cacao/80">
                  {feature.description}
                </p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
