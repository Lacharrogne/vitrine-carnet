import type { AdminInsights, CarnetKey } from '../../lib/adminMetrics'
import { formatEuro } from '../../lib/subscription'

/**
 * Tableau de bord de la console : où en est le carnet d'abonnés, cette
 * semaine. Toutes les valeurs viennent de `computeInsights` (pur, testé).
 */

function Tile({
  label,
  value,
  hint,
  tone = 'bg-card',
  accent = 'text-espresso',
}: {
  label: string
  value: string | number
  hint?: string
  tone?: string
  accent?: string
}) {
  return (
    <div className={`rounded-2xl border border-bark p-5 shadow-soft ${tone}`}>
      <p className="text-xs font-black uppercase tracking-[0.14em] text-cacao">{label}</p>
      <p className={`mt-2 font-display text-3xl font-black ${accent}`}>{value}</p>
      {hint && <p className="mt-1 text-xs font-semibold text-cacao">{hint}</p>}
    </div>
  )
}

const CARNET_LABEL: Record<CarnetKey, { name: string; unit: string; tone: string }> = {
  recettes: { name: 'Recettes', unit: 'recette', tone: 'bg-terracotta-soft' },
  budget: { name: 'Budget', unit: 'transaction', tone: 'bg-sage-soft' },
  sport: { name: 'Sport', unit: 'séance', tone: 'bg-azure-soft' },
}

const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? 's' : ''}`

const percent = (value: number | null) =>
  value === null ? '—' : `${Math.round(value * 100)} %`

const weekLabel = (start: number) =>
  new Date(start).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })

export default function InsightsPanel({ insights }: { insights: AdminInsights }) {
  const { stages } = insights
  const maxSignups = Math.max(1, ...insights.signupsByWeek.map((week) => week.count))
  const thisWeek = insights.signupsByWeek[insights.signupsByWeek.length - 1]?.count ?? 0

  return (
    <section aria-label="Tableau de bord">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Tile
          label="Revenu / mois"
          value={formatEuro(insights.mrr)}
          hint={`${plural(insights.payingAll, 'suite')} · ${insights.payingSingle} carnet${insights.payingSingle > 1 ? 's' : ''} seul${insights.payingSingle > 1 ? 's' : ''} · formule mensuelle`}
          tone="bg-sage-soft"
          accent="text-sage-deep"
        />
        <Tile
          label="Clients payants"
          value={stages.paying}
          hint={
            stages.cancelling + stages.at_risk > 0
              ? `+ ${stages.cancelling} résilié${stages.cancelling > 1 ? 's' : ''} en cours · ${stages.at_risk} paiement${stages.at_risk > 1 ? 's' : ''} en échec`
              : `${stages.comp} accès offert${stages.comp > 1 ? 's' : ''} en plus`
          }
        />
        <Tile
          label="Essais en cours"
          value={stages.trial}
          hint={`${insights.trialsEndingSoon.length} finissent d’ici 3 jours`}
          tone="bg-honey-soft"
          accent="text-honey-deep"
        />
        <Tile
          label="Conversion"
          value={percent(insights.conversion)}
          hint={
            insights.conversionBase
              ? `des ${insights.conversionBase} essais terminés ont souscrit`
              : 'Aucun essai terminé pour l’instant'
          }
          tone="bg-bonbon-soft"
          accent="text-bonbon-deep"
        />
        <Tile
          label="Connectés 7 j"
          value={insights.active7d ?? '—'}
          hint={insights.active30d === null ? 'Migration 0024 requise' : `${insights.active30d} sur 30 jours`}
          accent="text-azure-deep"
        />
        <Tile label="Comptes" value={insights.total} hint={`${thisWeek} inscrit${thisWeek > 1 ? 's' : ''} cette semaine`} />
        <Tile
          label="Partis"
          value={stages.churned}
          hint="ont payé, puis arrêté"
          accent="text-terracotta-deep"
        />
        <Tile
          label="Essais non convertis"
          value={stages.trial_over}
          hint="essai fini, sans abonnement"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-bark bg-card p-5 shadow-soft">
          <h2 className="font-display text-lg font-black text-espresso">Inscriptions par semaine</h2>
          <ol className="mt-4 flex h-36 items-end gap-2" aria-label="Inscriptions des 8 dernières semaines">
            {insights.signupsByWeek.map((week) => (
              <li key={week.weekStart} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
                <span className="text-xs font-black text-espresso">{week.count}</span>
                <span
                  className="w-full rounded-t-lg border border-bark bg-bonbon"
                  style={{ height: `${Math.max(4, (week.count / maxSignups) * 100)}%` }}
                  aria-hidden="true"
                />
                <span className="max-w-full truncate text-[10px] font-bold text-cacao">{weekLabel(week.weekStart)}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="rounded-2xl border border-bark bg-card p-5 shadow-soft">
          <h2 className="font-display text-lg font-black text-espresso">Contenu ajouté (7 j)</h2>
          <p className="mt-1 text-xs font-semibold text-cacao">Qui a créé quelque chose dans chaque carnet cette semaine (une simple visite ne compte pas).</p>
          {insights.carnets === null ? (
            <p className="mt-3 text-sm font-semibold text-cacao">
              Appliquez la migration <code>0024_admin_insights.sql</code> pour voir qui utilise quel carnet.
            </p>
          ) : (
            <ul className="mt-4 grid grid-cols-1 gap-3">
              {(Object.keys(CARNET_LABEL) as CarnetKey[]).map((key) => {
                const label = CARNET_LABEL[key]
                const usage = insights.carnets?.[key] ?? { users: 0, items: 0 }
                return (
                  <li key={key} className={`flex items-center justify-between gap-3 rounded-xl border border-bark px-4 py-3 ${label.tone}`}>
                    <span className="font-bold text-espresso">{label.name}</span>
                    <span className="text-right text-sm font-semibold text-cacao">
                      {plural(usage.users, 'personne')} · {plural(usage.items, label.unit)} ajoutée{usage.items > 1 ? 's' : ''}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <AlertList
          title="Essais qui se terminent bientôt"
          empty="Aucun essai ne se termine dans les 3 jours."
          items={insights.trialsEndingSoon.map((item) => ({
            email: item.email,
            note: item.daysLeft <= 1 ? 'dernier jour' : `${item.daysLeft} jours`,
          }))}
        />
        <AlertList
          title="Essais finis cette semaine, sans abonnement"
          empty="Personne cette semaine."
          items={insights.recentlyExpired.map((item) => ({
            email: item.email,
            note: item.daysLeft === 0 ? 'aujourd’hui' : `il y a ${-item.daysLeft} j`,
          }))}
        />
      </div>
    </section>
  )
}

function AlertList({
  title,
  empty,
  items,
}: {
  title: string
  empty: string
  items: { email: string; note: string }[]
}) {
  return (
    <div className="rounded-2xl border border-bark bg-card p-5 shadow-soft">
      <h2 className="font-display text-lg font-black text-espresso">
        {title} ({items.length})
      </h2>
      {items.length === 0 ? (
        <p className="mt-2 text-sm font-semibold text-cacao">{empty}</p>
      ) : (
        <ul className="mt-3 grid grid-cols-1 gap-2">
          {items.slice(0, 10).map((item) => (
            <li key={item.email} className="flex items-center justify-between gap-3 rounded-xl bg-linen px-3 py-2 text-sm">
              <span className="min-w-0 truncate font-semibold text-espresso">{item.email}</span>
              <span className="shrink-0 font-bold text-cacao">{item.note}</span>
            </li>
          ))}
        </ul>
      )}
      {items.length > 10 && (
        <p className="mt-2 text-xs font-semibold text-cacao">… et {items.length - 10} autres.</p>
      )}
    </div>
  )
}
