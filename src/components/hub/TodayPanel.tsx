import { useEffect, useState, type ReactNode } from 'react'
import { ArrowRight } from 'lucide-react'

import { getTodayKeys, loadToday, MEAL_LABELS, type TodayData } from '../../lib/today'

const URLS = {
  recettes: 'https://recettes.lescarnets.app',
  budget: 'https://budget.lescarnets.app',
  sport: 'https://sport.lescarnets.app',
}

// Classes écrites en entier pour que Tailwind les repère.
const GRID_COLS: Record<number, string> = { 2: 'md:grid-cols-2', 3: 'md:grid-cols-3' }

const euro = (value: number) =>
  value.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })

function relativeDay(date: string, today: string) {
  if (date === today) return 'aujourd’hui'
  const diff = Math.round(
    (new Date(`${date}T00:00:00`).getTime() - new Date(`${today}T00:00:00`).getTime()) / 86_400_000,
  )
  if (diff === 1) return 'demain'
  return new Date(`${date}T00:00:00`).toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

type TodayPanelProps = {
  /** Carnets accessibles (essai ou abonnement) : les autres ne s'affichent pas. */
  isAccessible: (id: 'recettes' | 'budget' | 'sport') => boolean
}

/**
 * « Aujourd'hui » : le menu du jour, la prochaine séance et les dépenses du
 * mois, réunis en haut du Hub. Lecture seule ; voir `src/lib/today.ts`.
 */
export default function TodayPanel({ isAccessible }: TodayPanelProps) {
  const [data, setData] = useState<TodayData | null>(null)
  const { today } = getTodayKeys()

  useEffect(() => {
    let ignore = false
    loadToday()
      .then((result) => {
        if (!ignore) setData(result)
      })
      .catch(() => {
        if (!ignore) setData({ meals: null, sport: null, budget: null })
      })
    return () => {
      ignore = true
    }
  }, [])

  const tiles = (['recettes', 'sport', 'budget'] as const).filter(isAccessible)
  if (tiles.length === 0) return null

  const dateLabel = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

  return (
    <section className="mt-6 rounded-[2rem] bg-card p-6 shadow-card ring-1 ring-bark sm:p-8" aria-labelledby="today-title">
      <p className="text-xs font-black uppercase tracking-[0.2em] text-terracotta-deep">{dateLabel}</p>
      <h2 id="today-title" className="mt-2 font-display text-2xl font-black text-espresso sm:text-3xl">
        Aujourd’hui
      </h2>

      <div className={`mt-5 grid grid-cols-1 gap-4 ${GRID_COLS[tiles.length] ?? ''}`}>
        {tiles.map((id) => {
          if (id === 'recettes') {
            const meals = data?.meals
            return (
              <Tile key={id} tone="bg-terracotta-soft/70" emoji="🍳" title="Au menu" href={`${URLS.recettes}/planning`} cta={meals && meals.length > 0 ? 'Voir le planning' : 'Planifier mes repas'}>
                {data === null ? (
                  <Loading />
                ) : !meals ? (
                  <p>Ouvrez votre carnet pour voir le menu.</p>
                ) : meals.length === 0 ? (
                  <p>Rien de prévu au menu pour aujourd’hui.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {meals.slice(0, 3).map((meal) => (
                      <li key={meal.mealKey}>
                        <span className="font-bold text-hazel">{MEAL_LABELS[meal.mealKey] ?? meal.mealKey} · </span>
                        <a href={`${URLS.recettes}/recipes/${meal.recipeId}`} className="font-black text-espresso underline decoration-terracotta/40 underline-offset-2 hover:decoration-terracotta">
                          {meal.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </Tile>
            )
          }

          if (id === 'sport') {
            const sport = data?.sport
            return (
              <Tile key={id} tone="bg-azure-soft/70" emoji="🏃" title="Sport" href={`${URLS.sport}/planning`} cta={sport?.next ? 'Voir mon planning' : 'Planifier une séance'}>
                {data === null ? (
                  <Loading />
                ) : !sport ? (
                  <p>Ouvrez votre carnet pour voir vos séances.</p>
                ) : (
                  <>
                    {sport.next ? (
                      <p>
                        <span className="font-black text-espresso">{sport.next.title}</span>{' '}
                        {relativeDay(sport.next.date, today)}
                        {sport.next.duration > 0 ? ` · ${sport.next.duration} min` : ''}
                      </p>
                    ) : (
                      <p>Aucune séance prévue.</p>
                    )}
                    <p className="mt-1.5 text-hazel">
                      {sport.weekCount === 0
                        ? 'Pas encore de séance cette semaine.'
                        : `${sport.weekCount} séance${sport.weekCount > 1 ? 's' : ''} cette semaine.`}
                    </p>
                  </>
                )}
              </Tile>
            )
          }

          const budget = data?.budget
          return (
            <Tile key={id} tone="bg-sage-soft/80" emoji="🪙" title="Budget" href={`${URLS.budget}/transactions?action=new`} cta="Ajouter une dépense">
              {data === null ? (
                <Loading />
              ) : !budget ? (
                <p>Ouvrez votre carnet pour voir vos dépenses.</p>
              ) : (
                <>
                  <p>
                    <span className="font-display text-2xl font-black text-espresso">{euro(budget.monthSpent)}</span>{' '}
                    dépensés ce mois-ci
                  </p>
                  <p className="mt-1.5 text-hazel">
                    {budget.todaySpent > 0 ? `Dont ${euro(budget.todaySpent)} aujourd’hui.` : 'Aucune dépense notée aujourd’hui.'}
                  </p>
                </>
              )}
            </Tile>
          )
        })}
      </div>
    </section>
  )
}

function Loading() {
  return <p className="animate-pulse text-hazel">Chargement…</p>
}

function Tile({
  tone,
  emoji,
  title,
  href,
  cta,
  children,
}: {
  tone: string
  emoji: string
  title: string
  href: string
  cta: string
  children: ReactNode
}) {
  return (
    <article className={`flex flex-col rounded-[1.5rem] p-5 ring-1 ring-bark ${tone}`}>
      <p className="flex items-center gap-2 text-sm font-black uppercase tracking-wide text-cacao">
        <span aria-hidden="true">{emoji}</span> {title}
      </p>
      <div className="mt-3 text-sm leading-6 text-cacao">{children}</div>
      <a href={href} className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-black text-espresso hover:underline">
        {cta} <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </a>
    </article>
  )
}
