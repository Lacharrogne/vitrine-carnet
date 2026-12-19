import SectionHeader from './SectionHeader'

const PAIN_POINTS = [
  {
    emoji: '😵‍💫',
    title: 'Tout est éparpillé',
    description:
      'La recette du gratin dans une capture d’écran, le budget dans un tableur, le programme de muscu dans les notes du téléphone.',
  },
  {
    emoji: '🧾',
    title: "L'argent qui file",
    description:
      'Le 20 du mois, le compte est déjà juste et on ne sait pas trop où est passé l’argent.',
  },
  {
    emoji: '🍳',
    title: 'Qu’est-ce qu’on mange ce soir ?',
    description:
      'La même question tous les soirs, et la liste de courses oubliée sur la table de la cuisine.',
  },
  {
    emoji: '🎯',
    title: 'Le sport qui s’arrête',
    description:
      'Trois semaines de motivation, puis plus rien. Sans rien noter, on ne voit pas qu’on progresse.',
  },
]

export default function ProblemSolution() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
      <SectionHeader
        centered
        eyebrow="Vous vous reconnaissez ?"
        title="Des petits tracas qu’on connaît tous"
        subtitle="Les Carnets sont nés de ces situations-là."
      />

      <div className="mt-9 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
        {PAIN_POINTS.map((point) => (
          <div
            key={point.title}
            className="flex gap-4 rounded-card bg-card p-5 shadow-soft ring-1 ring-bark"
          >
            <span className="mt-0.5 shrink-0 text-3xl">{point.emoji}</span>
            <div>
              <h3 className="font-display text-base font-bold text-espresso">
                {point.title}
              </h3>
              <p className="mt-1 text-sm leading-6 text-cacao/80">
                {point.description}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 overflow-hidden rounded-card bg-terracotta-soft p-6 shadow-card">
        <p className="font-display text-xl font-bold text-terracotta-deep">
          Un carnet par sujet, un seul compte.
        </p>
        <p className="mt-2 max-w-3xl leading-7 text-cacao/80">
          Chaque carnet s’occupe d’une chose : la cuisine, l’argent ou le
          sport. Ils partagent le même compte et le même abonnement, et vous
          passez de l’un à l’autre sans vous reconnecter.
        </p>
      </div>
    </section>
  )
}
