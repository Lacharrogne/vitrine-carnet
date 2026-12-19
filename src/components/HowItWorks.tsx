import SectionHeader from './SectionHeader'

const STEPS = [
  {
    number: '1',
    title: 'Choisissez votre carnet',
    description:
      'Recettes, budget ou sport : commencez par ce qui vous embête le plus en ce moment.',
  },
  {
    number: '2',
    title: 'Créez votre compte',
    description:
      'Un email et un mot de passe, sans carte bancaire. L’essai gratuit démarre tout de suite.',
  },
  {
    number: '3',
    title: 'Notez au fil des jours',
    description:
      'Une recette, une dépense, une séance. Au bout d’une semaine, le carnet commence à vous rendre service.',
  },
]

export default function HowItWorks() {
  return (
    <section id="comment-ca-marche" className="scroll-mt-20">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
        <SectionHeader
          centered
          eyebrowClassName="text-sage-deep"
          eyebrow="En pratique"
          title="Comment ça marche"
        />

        <div className="mt-9 grid grid-cols-1 gap-5 md:grid-cols-3">
          {STEPS.map((step) => (
            <div
              key={step.number}
              className="relative rounded-card bg-card p-6 shadow-soft ring-1 ring-bark"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-terracotta font-display text-xl font-black text-espresso shadow-soft">
                {step.number}
              </span>

              <h3 className="mt-4 font-display text-lg font-bold text-espresso">
                {step.title}
              </h3>

              <p className="mt-2 text-sm leading-6 text-cacao/80">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
