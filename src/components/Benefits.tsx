import { CreditCard, KeyRound, PlusCircle, RefreshCw } from 'lucide-react'

const BENEFITS = [
  {
    icon: KeyRound,
    title: 'Un seul compte',
    description:
      'Connectez-vous une fois, puis passez d’un carnet à l’autre sans retaper votre mot de passe.',
  },
  {
    icon: CreditCard,
    title: 'Un seul abonnement',
    description:
      'L’abonnement suite ouvre tous les carnets. Pas besoin de payer chaque appli séparément.',
  },
  {
    icon: RefreshCw,
    title: 'Tout synchronisé',
    description:
      'Ce que vous notez sur le téléphone est là sur l’ordinateur, et inversement.',
  },
  {
    icon: PlusCircle,
    title: 'Les prochains inclus',
    description:
      'Quand un nouveau carnet sort, il est compris dans l’abonnement suite, sans supplément.',
  },
]

export default function Benefits() {
  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
        <div className="relative overflow-hidden rounded-[2rem] bg-espresso px-6 py-10 shadow-lift sm:rounded-[2.5rem] sm:px-10 sm:py-14">
          <div className="relative">
            <p className="text-sm font-bold uppercase tracking-[0.12em] text-honey">
              L’avantage de la suite
            </p>
            <h2 className="mt-2 max-w-2xl font-display text-3xl font-black leading-tight text-white sm:text-4xl">
              Un compte, un abonnement, tous vos carnets
            </h2>

            <div className="mt-9 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {BENEFITS.map((benefit) => {
                const Icon = benefit.icon

                return (
                  <div key={benefit.title}>
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10">
                      <Icon className="h-5 w-5 text-honey" />
                    </span>
                    <h3 className="mt-4 font-display text-lg font-bold text-white">
                      {benefit.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-6 text-cream-100/80">
                      {benefit.description}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
