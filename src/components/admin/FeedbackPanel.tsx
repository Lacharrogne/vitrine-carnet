import { useCallback, useEffect, useMemo, useState } from 'react'

import {
  listFeedback,
  setFeedbackPublished,
  setFeedbackStatus,
  type Feedback,
  type FeedbackStatus,
} from '../../lib/admin'

/**
 * Avis envoyés depuis la page « Avis » de chaque carnet.
 *
 * Pendant des erreurs remontées : ici, ce que personne d'autre ne dira — ce
 * qui manque, ce qui agace, ce qui plaît. Chaque avis se classe « lu » puis
 * « traité » pour que rien ne reste sans suite.
 */

const KIND_LABEL: Record<Feedback['kind'], string> = {
  bug: '🐞 Problème',
  idea: '💡 Idée',
  praise: '❤️ Bravo',
  other: '💬 Autre',
}

const STATUS_LABEL: Record<FeedbackStatus, string> = {
  new: 'Nouveau',
  read: 'Lu',
  done: 'Traité',
}

const APP_STYLE: Record<string, string> = {
  recettes: 'bg-terracotta-soft text-terracotta-deep',
  budget: 'bg-sage-soft text-sage-deep',
  sport: 'bg-azure-soft text-azure-deep',
  vitrine: 'bg-linen text-cacao',
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString('fr-FR', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

export default function FeedbackPanel() {
  const [items, setItems] = useState<Feedback[]>([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [statusFilter, setStatusFilter] = useState<'open' | FeedbackStatus | 'all'>('open')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setItems(await listFeedback())
      setMessage('')
    } catch {
      setMessage(
        'Impossible de charger les avis. La migration 0021 est-elle appliquée ?',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const visible = useMemo(() => {
    if (statusFilter === 'all') return items
    if (statusFilter === 'open') return items.filter((item) => item.status !== 'done')
    return items.filter((item) => item.status === statusFilter)
  }, [items, statusFilter])

  const ratings = items.filter((item) => item.rating !== null)
  const average =
    ratings.length > 0
      ? ratings.reduce((total, item) => total + (item.rating ?? 0), 0) / ratings.length
      : null
  const newCount = items.filter((item) => item.status === 'new').length

  const changeStatus = async (id: string, status: FeedbackStatus) => {
    try {
      await setFeedbackStatus(id, status)
      setItems((current) =>
        current.map((item) => (item.id === id ? { ...item, status } : item)),
      )
    } catch {
      setMessage('Le changement de statut a échoué.')
    }
  }

  const togglePublished = async (item: Feedback) => {
    const published = !item.published
    try {
      await setFeedbackPublished(item.id, published)
      setItems((current) =>
        current.map((row) => (row.id === item.id ? { ...row, published } : row)),
      )
    } catch {
      setMessage(
        'La publication a échoué. La migration 0023 est-elle appliquée ?',
      )
    }
  }

  const publishedCount = items.filter((item) => item.published).length

  return (
    <section className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-black text-espresso">
          Avis reçus ({items.length}
          {newCount > 0 ? ` · ${newCount} nouveau${newCount > 1 ? 'x' : ''}` : ''})
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}
            className="rounded-full border border-bark bg-card px-3 py-2 text-sm font-semibold text-cacao"
            aria-label="Filtrer par statut"
          >
            <option value="open">À traiter</option>
            <option value="new">Nouveaux</option>
            <option value="read">Lus</option>
            <option value="done">Traités</option>
            <option value="all">Tous</option>
          </select>

          <button
            type="button"
            onClick={() => void load()}
            className="rounded-full border border-bark px-4 py-2 text-sm font-bold text-cacao transition hover:bg-linen"
          >
            Rafraîchir
          </button>
        </div>
      </div>

      <p className="mt-1 text-xs font-semibold text-hazel">
        {average !== null
          ? `Note moyenne : ${average.toFixed(1).replace('.', ',')} / 5 sur ${ratings.length} avis notés.`
          : 'Aucune note pour l’instant.'}
        {` ${publishedCount} avis affiché${publishedCount > 1 ? 's' : ''} sur la vitrine.`}
      </p>

      {message && (
        <p className="mt-3 rounded-xl bg-linen px-4 py-2.5 text-sm font-semibold text-cacao">
          {message}
        </p>
      )}

      {loading ? (
        <p className="mt-4 text-sm font-semibold text-hazel">Chargement…</p>
      ) : visible.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-bark bg-card px-4 py-6 text-center text-sm font-semibold text-hazel">
          Aucun avis ici.
        </p>
      ) : (
        <ul className="mt-4 grid grid-cols-1 gap-3">
          {visible.map((item) => (
            <li key={item.id} className="rounded-2xl border border-bark bg-card p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-black ${
                    APP_STYLE[item.app] ?? 'bg-linen text-cacao'
                  }`}
                >
                  {item.app}
                </span>
                <span className="rounded-full bg-linen px-2.5 py-0.5 text-xs font-bold text-cacao">
                  {KIND_LABEL[item.kind] ?? item.kind}
                </span>
                {item.rating !== null && (
                  <span className="text-xs font-black text-honey" aria-label={`${item.rating} sur 5`}>
                    {'★'.repeat(item.rating)}
                    <span className="text-bark">{'★'.repeat(5 - item.rating)}</span>
                  </span>
                )}
                {item.public_consent && (
                  <span className="rounded-full bg-sage-soft px-2.5 py-0.5 text-xs font-black text-sage-deep">
                    {item.published ? '🌐 Sur la vitrine' : 'Accepte la publication'}
                    {item.public_name ? ` · ${item.public_name}` : ''}
                  </span>
                )}
                {item.status === 'new' && (
                  <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-black text-red-700">
                    Nouveau
                  </span>
                )}
              </div>

              <p className="mt-2 whitespace-pre-line break-words font-semibold text-espresso">
                {item.message}
              </p>

              <p className="mt-1 break-words text-xs font-semibold text-hazel">
                {formatDate(item.created_at)}
                {item.path ? ` · ${item.path}` : ''}
                {item.user_id ? '' : ' · sans compte'}
                {item.contact_email ? ` · répondre à ${item.contact_email}` : ''}
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                {(['new', 'read', 'done'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => void changeStatus(item.id, status)}
                    disabled={item.status === status}
                    className="rounded-full border border-bark px-3 py-1.5 text-xs font-bold text-cacao transition hover:bg-linen disabled:bg-espresso disabled:text-white"
                  >
                    {STATUS_LABEL[status]}
                  </button>
                ))}
                {item.public_consent && (
                  <button
                    type="button"
                    onClick={() => void togglePublished(item)}
                    aria-pressed={item.published}
                    className={
                      item.published
                        ? 'rounded-full border border-bark bg-sage px-3 py-1.5 text-xs font-black text-espresso transition hover:bg-sage-soft'
                        : 'rounded-full border border-bark px-3 py-1.5 text-xs font-bold text-sage-deep transition hover:bg-sage-soft'
                    }
                  >
                    {item.published ? 'Retirer de la vitrine' : 'Afficher sur la vitrine'}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
