import { useEffect, useState, type ReactNode } from 'react'
import { ArrowDownRight, ArrowRight, ArrowUpRight } from 'lucide-react'

import ChloeBust from '../playful/ChloeBust'
import { buildWeekHeadline, getTrend, loadWeek, type Trend, type WeekData } from '../../lib/weekly'

const URLS = {
  recettes: 'https://recettes.lescarnets.app',
  budget: 'https://budget.lescarnets.app',
  sport: 'https://sport.lescarnets.app',
}

// Classes écrites en entier pour que Tailwind les repère.
const GRID_COLS: Record<number, string> = { 2: 'md:grid-cols-2', 3: 'md:grid-cols-3' }

const euro = (value: number) => value.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })

function formatMinutes(minutes: number) {
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest === 0 ? `${hours} h` : `${hours} h ${String(rest).padStart(2, '0')}`
}

type WeekRecapProps = {
  /** Carnets accessibles (essai ou abonnement) : les autres ne s'affichent pas. */
  isAccessible: (id: 'recettes' | 'budget' | 'sport') => boolean
}

/**
 * « Ma semaine » : le bilan des trois carnets depuis lundi, comparé à la même
 * portion de la semaine dernière, avec un mot de Chloé. Lecture seule ; toute
 * la logique est dans `src/lib/weekly.ts`.
 */
export default function WeekRecap({ isAccessible }: WeekRecapProps) {
  const [data, setData] = useState<WeekData | null>(null)

  useEffect(() => {
    let ignore = false
    loadWeek()
      .then((result) => {
        if (!ignore) setData(result)
      })
      .catch(() => {
        if (!ignore) setData(null)
      })
    return () => {
      ignore = true
    }
  }, [])

  const tiles = (['budget', 'sport', 'recettes'] as const).filter(isAccessible)
  if (tiles.length === 0) return null

  // Le mot de Chloé ne s'appuie que sur les carnets accessibles.
  const headline = data
    ? buildWeekHeadline({
        budget: isAccessible('budget') ? data.budget : null,
        sport: isAccessible('sport') ? data.sport : null,
        kitchen: isAccessible('recettes') ? data.kitchen : null,
      })
    : null

  return (
    <section className="mt-6 rounded-[2rem] bg-card p-6 shadow-card ring-1 ring-bark sm:p-8" aria-labelledby="week-title">
      <p className="text-xs font-black uppercase tracking-[0.2em] text-terracotta-deep">Depuis lundi</p>
      <h2 id="week-title" className="mt-2 font-display text-2xl font-black text-espresso sm:text-3xl">
        Ma semaine
      </h2>

      <div className="mt-4 flex items-center gap-3 rounded-[1.5rem] bg-honey-soft/70 p-4 ring-1 ring-bark">
        <ChloeBust className="h-14 w-14 shrink-0" />
        <p className="text-sm font-bold leading-6 text-espresso" aria-live="polite">
          {headline ?? 'Chloé fait les comptes de la semaine…'}
        </p>
      </div>

      <div className={`mt-4 grid grid-cols-1 gap-4 ${GRID_COLS[tiles.length] ?? ''}`}>
        {tiles.map((id) => {
          if (id === 'budget') {
            const budget = data?.budget
            return (
              <Tile key={id} tone="bg-sage-soft/80" emoji="🪙" title="Dépenses" href={`${URLS.budget}/statistiques`} cta="Voir mes statistiques">
                {data === null ? (
                  <Loading />
                ) : !budget ? (
                  <p>Ouvrez votre carnet pour voir vos dépenses.</p>
                ) : (
                  <>
                    <p>
                      <span className="font-display text-2xl font-black text-espresso">{euro(budget.thisWeek)}</span>{' '}
                      dépensés
                    </p>
                    <TrendLine trend={getTrend(budget.thisWeek, budget.lastWeek)} hasPrevious={budget.lastWeek > 0} lowerIsBetter />
                    {budget.topCategory ? (
                      <p className="mt-1 text-hazel">
                        Surtout : {budget.topCategory.label} ({euro(budget.topCategory.amount)})
                      </p>
                    ) : null}
                  </>
                )}
              </Tile>
            )
          }

          if (id === 'sport') {
            const sport = data?.sport
            return (
              <Tile key={id} tone="bg-azure-soft/70" emoji="🏃" title="Sport" href={`${URLS.sport}/progress`} cta="Voir ma progression">
                {data === null ? (
                  <Loading />
                ) : !sport ? (
                  <p>Ouvrez votre carnet pour voir vos séances.</p>
                ) : (
                  <>
                    <p>
                      <span className="font-display text-2xl font-black text-espresso">{sport.sessions}</span>{' '}
                      séance{sport.sessions > 1 ? 's' : ''}
                      {sport.minutes > 0 ? ` · ${formatMinutes(sport.minutes)}` : ''}
                    </p>
                    <TrendLine trend={getTrend(sport.minutes, sport.lastMinutes)} hasPrevious={sport.lastMinutes > 0} label="de temps actif" />
                  </>
                )}
              </Tile>
            )
          }

          const kitchen = data?.kitchen
          return (
            <Tile key={id} tone="bg-terracotta-soft/70" emoji="🍳" title="Cuisine" href={`${URLS.recettes}/planning`} cta="Voir mon planning">
              {data === null ? (
                <Loading />
              ) : !kitchen ? (
                <p>Ouvrez votre carnet pour voir vos repas.</p>
              ) : (
                <>
                  <p>
                    <span className="font-display text-2xl font-black text-espresso">{kitchen.cooked}</span>{' '}
                    recette{kitchen.cooked > 1 ? 's' : ''} cuisinée{kitchen.cooked > 1 ? 's' : ''}
                  </p>
                  <p className="mt-1 text-hazel">
                    {kitchen.planned === 0
                      ? 'Aucun repas au planning.'
                      : `${kitchen.planned} repas au planning de la semaine.`}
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

function TrendLine({
  trend,
  hasPrevious,
  lowerIsBetter = false,
  label = '',
}: {
  trend: Trend
  hasPrevious: boolean
  lowerIsBetter?: boolean
  label?: string
}) {
  if (!hasPrevious) {
    return <p className="mt-1 text-hazel">Rien à comparer avec la semaine dernière.</p>
  }
  if (trend.direction === 'same') {
    return <p className="mt-1 text-hazel">Comme la semaine dernière.</p>
  }

  const good = lowerIsBetter ? trend.direction === 'down' : trend.direction === 'up'
  const Icon = trend.direction === 'up' ? ArrowUpRight : ArrowDownRight
  return (
    <p className={`mt-1 flex items-start gap-1 font-bold ${good ? 'text-sage-deep' : 'text-hazel'}`}>
      <Icon className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>
        {trend.direction === 'up' ? '+' : '−'}
        {trend.percent}&nbsp;% {label ? `${label} ` : ''}vs semaine dernière
      </span>
    </p>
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
