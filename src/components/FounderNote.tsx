import { Heart, Shield, Unlock } from 'lucide-react'

const PROMISES = [
  {
    icon: Heart,
    title: 'Utilisé à la maison',
    text: 'On s’en sert tous les jours. Quand quelque chose nous agace, on le corrige.',
  },
  {
    icon: Shield,
    title: 'Vos données restent privées',
    text: 'Pas de publicité, pas de revente de données. Vos recettes et vos comptes n’appartiennent qu’à vous.',
  },
  {
    icon: Unlock,
    title: 'Sans engagement',
    text: 'Essai gratuit sans carte bancaire. L’abonnement se résilie depuis votre espace, quand vous voulez.',
  },
]

export default function FounderNote() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
      <div className="relative overflow-hidden rounded-[2rem] bg-card p-8 shadow-card ring-1 ring-bark sm:p-12">
        <div className="relative grid grid-cols-1 gap-10 lg:grid-cols-2 lg:items-center lg:gap-14">
          {/* Intention */}
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3.5 py-1.5 text-xs font-black uppercase tracking-[0.14em] text-terracotta-deep shadow-soft ring-1 ring-bark">
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
              Notre intention
            </span>

            <h2 className="mt-4 font-display text-3xl font-black leading-tight text-espresso sm:text-4xl">
              Un carnet né à la maison
            </h2>

            <p className="mt-4 text-lg leading-8 text-cacao/80">
              «&nbsp;Au départ, on voulait juste retrouver nos recettes sans
              fouiller dans les captures d’écran. Puis il y a eu le budget,
              puis le carnet de sport pour noter les charges à la salle. On
              s’en sert tous les jours, et on les améliore à partir de ce qui
              nous gêne et de vos retours.&nbsp;»
            </p>

            <p className="mt-5 font-hand text-3xl text-terracotta-deep">
              L’équipe Les Carnets
            </p>
          </div>

          {/* Engagements */}
          <div className="grid grid-cols-1 gap-4">
            {PROMISES.map((promise) => {
              const Icon = promise.icon
              return (
                <div
                  key={promise.title}
                  className="flex gap-4 rounded-2xl bg-paper p-5 ring-1 ring-bark"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-terracotta-soft text-terracotta-deep">
                    <Icon className="h-5 w-5" />
                  </span>

                  <div>
                    <p className="font-bold text-espresso">{promise.title}</p>
                    <p className="mt-1 text-sm leading-6 text-cacao/80">
                      {promise.text}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
