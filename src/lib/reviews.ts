import { supabase } from './supabase'

/**
 * Avis publiés sur la vitrine (migration 0023).
 *
 * Un avis n'apparaît ici que si son auteur l'a accepté à l'envoi ET que
 * l'équipe l'a choisi dans la console d'administration. La vitrine ne lit
 * jamais la table `feedback` : elle passe par `get_public_reviews`, qui ne
 * renvoie ni l'utilisateur, ni l'e-mail, ni la page d'origine.
 */

export type ReviewApp = 'recettes' | 'budget' | 'sport'

export type PublicReview = {
  app: ReviewApp
  rating: number | null
  message: string
  name: string
  date: string
}

type RawReview = {
  app?: unknown
  rating?: unknown
  message?: unknown
  public_name?: unknown
  created_at?: unknown
}

export const REVIEW_MESSAGE_MAX = 320
const APPS: readonly ReviewApp[] = ['recettes', 'budget', 'sport']

/** Coupe un long avis à la fin d'un mot, avec des points de suspension. */
export function shortenReview(message: string, max = REVIEW_MESSAGE_MAX): string {
  const clean = message.replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  const cut = clean.slice(0, max)
  const lastSpace = cut.lastIndexOf(' ')
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:.!?-]+$/, '')}…`
}

/** Nettoie ce que renvoie la base : on n'affiche rien d'incomplet. */
export function normalizeReviews(rows: unknown): PublicReview[] {
  if (!Array.isArray(rows)) return []
  return (rows as RawReview[]).flatMap((row) => {
    const app = APPS.find((candidate) => candidate === row.app)
    const message = typeof row.message === 'string' ? shortenReview(row.message) : ''
    if (!app || message.length < 3) return []
    const rating =
      typeof row.rating === 'number' && Number.isInteger(row.rating) && row.rating >= 1 && row.rating <= 5
        ? row.rating
        : null
    const name = typeof row.public_name === 'string' ? row.public_name.trim().slice(0, 40) : ''
    return [
      {
        app,
        rating,
        message,
        name: name || 'Un utilisateur des Carnets',
        date: typeof row.created_at === 'string' ? row.created_at : '',
      },
    ]
  })
}

/** Mois et année seulement (« décembre 2026 ») : assez pour dater, sans plus. */
export function formatReviewDate(iso: string): string {
  const date = new Date(iso)
  if (!iso || Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
}

/** Liste vide en cas d'erreur (migration absente, réseau) : la section se cache. */
export async function loadPublicReviews(max = 6): Promise<PublicReview[]> {
  if (!supabase) return []
  try {
    const { data, error } = await supabase.rpc('get_public_reviews', { max_count: max })
    if (error) return []
    return normalizeReviews(data)
  } catch {
    return []
  }
}
