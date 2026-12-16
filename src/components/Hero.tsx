import { ArrowRight, Sparkles } from 'lucide-react'

import { CARNETS } from '../config'
import Button from './Button'
import ChloeBust from './playful/ChloeBust'

const ACCENT_DOT: Record<string, string> = {
  terracotta: 'bg-terracotta',
  sage: 'bg-sage-deep',
  azure: 'bg-azure',
  honey: 'bg-honey',
}

const PREVIEW_CARNETS = CARNETS.slice(0, 3)

/** Ce qui jaillit quand on touche un carnet de l'étagère (animations ludiques). */
const CARNET_BURST: Record<string, string> = {
  recettes: '🍓,🍋,🥕,🧁',
  budget: '🪙,💚,✨',
  sport: '⚡,💪,🔥',
}

export default function Hero() {
  return (
    <section id="top" className="relative overflow-hidden">
      <div className="mx-auto max-w-6xl px-5 pb-12 pt-12 sm:pb-16 sm:pt-16 lg:pt-20">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
          {/* ── Texte ── */}
          <div className="reveal flex flex-col">
            <span className="flex w-fit -rotate-2 items-center gap-2 rounded-full bg-honey px-4 py-2 text-sm font-extrabold text-espresso shadow-sm">
              <Sparkles className="h-4 w-4" />
              L’écosystème « Carnet »
            </span>

            <h1 className="mt-5 font-display text-4xl font-bold leading-[1.08] text-espresso sm:text-5xl lg:text-[4rem]">
              Une vie organisée,
              <br />
              <span className="text-gradient-warm">
                carnet après carnet
              </span>
              .
            </h1>

            <p className="mt-5 max-w-xl text-lg leading-8 text-cacao/80">
              Vos recettes, votre argent, votre forme : une famille
              d’applications claires et chaleureuses, pensées avec le même soin.
              Choisissez le carnet dont vous avez besoin — ils parlent tous la
              même langue.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Button
                href="#carnets"
                external={false}
                size="lg"
                className="w-full sm:w-auto"
              >
                Découvrir les carnets
                <ArrowRight className="h-4 w-4" />
              </Button>

              <Button
                href="#fonctionnalites"
                external={false}
                variant="secondary"
                size="lg"
                className="w-full sm:w-auto"
              >
                Pourquoi Les Carnets
              </Button>
            </div>

            <div className="mt-7 flex flex-wrap gap-2.5">
              {['14 jours d’essai gratuit', 'Sans publicité', 'Vos données privées'].map(
                (label) => (
                  <span
                    key={label}
                    className="flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-sm font-bold text-espresso shadow-soft"
                  >
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-sage-soft text-[10px] font-black text-sage-deep">
                      ✓
                    </span>
                    {label}
                  </span>
                ),
              )}
            </div>
          </div>

          {/* ── Aperçu de l'écosystème ── */}
          <div className="reveal animate-float relative mx-auto w-full max-w-sm pt-32 lg:mx-0">
            {/* Chloé présente son étagère de carnets */}
            <ChloeBust className="absolute left-8 top-0 h-44 w-auto" />

            <div className="absolute -right-3 top-28 z-20 flex rotate-3 items-center gap-1.5 rounded-full bg-espresso px-3 py-1.5 shadow-lift">
              <Sparkles className="h-3 w-3 text-honey" />
              <span className="text-xs font-black text-white">3 carnets</span>
            </div>

            <div className="relative z-10 rounded-[2rem] bg-bonbon p-4 shadow-lift">
              {/* En-tête mockup */}
              <div className="mb-4 flex items-center justify-between px-1">
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.12em] text-espresso">
                    Mon étagère
                  </p>
                  <p className="font-display text-lg font-bold text-espresso">
                    Mes carnets
                  </p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-terracotta text-lg font-bold text-espresso shadow-soft">
                  +
                </div>
              </div>

              {/* Carnets */}
              <div className="space-y-2">
                {PREVIEW_CARNETS.map((carnet, i) => (
                  <div
                    key={carnet.id}
                    data-burst={CARNET_BURST[carnet.id] ?? '💖,✨'}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl bg-card p-3 transition hover:-translate-y-0.5 ${
                      i === 0 ? 'shadow-md' : 'shadow-xs'
                    }`}
                  >
                    <img
                      src={carnet.logo}
                      alt=""
                      className="h-11 w-11 shrink-0 object-contain"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-espresso">
                        {carnet.name}
                      </p>
                      <p className="truncate text-xs text-hazel">
                        {carnet.tagline}
                      </p>
                    </div>
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                        ACCENT_DOT[carnet.accent]
                      }`}
                    />
                  </div>
                ))}
              </div>

              {/* Pied mockup */}
              <div className="mt-3 rounded-xl bg-honey p-3 shadow-xs">
                <p className="mb-2 text-xs font-bold text-espresso">
                  ✨ Essai gratuit, sans carte
                </p>
                <p className="text-xs leading-5 text-cacao">
                  Testez chaque carnet librement, puis gardez seulement celui
                  qui vous ressemble.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
