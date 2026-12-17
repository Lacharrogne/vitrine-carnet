import { PRICES, parseEuro } from './subscription'

/**
 * Tableau de bord de la console : indicateurs calculés à partir d'une ligne
 * par compte (RPC `admin_user_activity`, migration 0024). Fonctions pures et
 * testées — la page ne fait qu'afficher.
 *
 * Rappel du modèle (ARCHITECTURE.md) : l'essai gratuit de 14 jours part de la
 * création du compte, sans ligne d'abonnement ; un client payant a un
 * abonnement Lemon Squeezy `active` ; un accès offert a la source `comp`.
 */

export const TRIAL_DAYS = 14
const DAY = 24 * 60 * 60 * 1000

export type CarnetKey = 'recettes' | 'budget' | 'sport'

export type UserActivity = {
  user_id: string
  email: string
  created_at: string
  /** Absent si la migration 0024 n'est pas appliquée (repli sur `admin_users`). */
  last_sign_in_at?: string | null
  sub_status: string
  sub_source: string
  plan?: string | null
  ends_at?: string | null
  recipes_last_at?: string | null
  recipes_7d?: number | null
  transactions_last_at?: string | null
  transactions_7d?: number | null
  workouts_last_at?: string | null
  workouts_7d?: number | null
}

export type UserStage =
  | 'comp' // accès offert
  | 'paying' // abonnement actif
  | 'cancelling' // résilié, accès jusqu'à l'échéance
  | 'at_risk' // paiement en échec (past_due, unpaid)
  | 'trial' // essai gratuit en cours
  | 'churned' // a payé, ne paie plus
  | 'trial_over' // essai terminé sans abonnement

const time = (iso: string | null | undefined) => {
  if (!iso) return null
  const value = new Date(iso).getTime()
  return Number.isNaN(value) ? null : value
}

export function trialEnd(user: Pick<UserActivity, 'created_at'>): number {
  return (time(user.created_at) ?? 0) + TRIAL_DAYS * DAY
}

/** A déjà souscrit un abonnement payant (même s'il est terminé). */
export function hasEverSubscribed(user: UserActivity): boolean {
  return user.sub_source !== 'comp' && user.sub_status !== 'none' && user.sub_status !== 'on_trial'
}

export function userStage(user: UserActivity, now: number): UserStage {
  if (user.sub_source === 'comp') return 'comp'
  if (user.sub_status === 'active') return 'paying'
  if (user.sub_status === 'past_due' || user.sub_status === 'unpaid') return 'at_risk'
  if (user.sub_status === 'cancelled' && (time(user.ends_at) ?? 0) > now) return 'cancelling'
  if (trialEnd(user) > now) return 'trial'
  return hasEverSubscribed(user) ? 'churned' : 'trial_over'
}

/** Prix mensuel d'une formule : la suite (`all` ou vide) ou un carnet seul. */
export function monthlyPrice(plan: string | null | undefined): number {
  return parseEuro(!plan || plan === 'all' ? PRICES.all.monthly : PRICES.single.monthly)
}

/** Dernier signe de vie : connexion ou ajout dans un carnet. */
export function lastSeen(user: UserActivity): number | null {
  const times = [user.last_sign_in_at, user.recipes_last_at, user.transactions_last_at, user.workouts_last_at]
    .map(time)
    .filter((value): value is number => value !== null)
  return times.length ? Math.max(...times) : null
}

/** Lundi 0 h (heure locale) de la semaine qui contient `at`. */
export function weekStart(at: number): number {
  const date = new Date(at)
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7))
  return date.getTime()
}

export type TrialAlert = { email: string; daysLeft: number }

export type AdminInsights = {
  /** Faux si les données viennent du repli `admin_users` (pas d'activité). */
  hasActivity: boolean
  total: number
  stages: Record<UserStage, number>
  /** Revenu mensuel récurrent estimé (abonnements actifs, formule mensuelle). */
  mrr: number
  payingAll: number
  payingSingle: number
  /** Part des comptes à l'essai terminé qui ont souscrit (0–1), null si aucun. */
  conversion: number | null
  conversionBase: number
  active7d: number | null
  active30d: number | null
  carnets: Record<CarnetKey, { users: number; items: number }> | null
  /** Inscriptions par semaine, de la plus ancienne à la courante. */
  signupsByWeek: { weekStart: number; count: number }[]
  /** Essais qui finissent dans 3 jours ou moins. */
  trialsEndingSoon: TrialAlert[]
  /** Essais terminés ces 7 derniers jours sans abonnement. */
  recentlyExpired: TrialAlert[]
}

export function computeInsights(users: UserActivity[], now: number, weeks = 8): AdminInsights {
  const stages: Record<UserStage, number> = {
    comp: 0,
    paying: 0,
    cancelling: 0,
    at_risk: 0,
    trial: 0,
    churned: 0,
    trial_over: 0,
  }
  let mrr = 0
  let payingAll = 0
  let payingSingle = 0
  let conversionBase = 0
  let converted = 0
  const trialsEndingSoon: TrialAlert[] = []
  const recentlyExpired: TrialAlert[] = []

  const hasActivity = users.some((user) => user.last_sign_in_at !== undefined)
  let active7d = 0
  let active30d = 0
  const carnets: Record<CarnetKey, { users: number; items: number }> = {
    recettes: { users: 0, items: 0 },
    budget: { users: 0, items: 0 },
    sport: { users: 0, items: 0 },
  }

  // Pas de « - 7 jours en millisecondes » : un passage à l'heure d'été
  // décalerait les lundis d'une heure.
  const signups = Array.from({ length: weeks }, (_, index) => {
    const monday = new Date(weekStart(now))
    monday.setDate(monday.getDate() - (weeks - 1 - index) * 7)
    return { weekStart: monday.getTime(), count: 0 }
  })

  for (const user of users) {
    const stage = userStage(user, now)
    stages[stage] += 1

    if (stage === 'paying') {
      mrr += monthlyPrice(user.plan)
      if (!user.plan || user.plan === 'all') payingAll += 1
      else payingSingle += 1
    }

    const end = trialEnd(user)
    if (stage !== 'comp' && (end <= now || hasEverSubscribed(user))) {
      conversionBase += 1
      if (hasEverSubscribed(user)) converted += 1
    }

    if (stage === 'trial') {
      const daysLeft = Math.ceil((end - now) / DAY)
      if (daysLeft <= 3) trialsEndingSoon.push({ email: user.email, daysLeft })
    }
    if (stage === 'trial_over' && now - end <= 7 * DAY) {
      recentlyExpired.push({ email: user.email, daysLeft: -Math.floor((now - end) / DAY) })
    }

    const created = weekStart(time(user.created_at) ?? 0)
    const bucket = signups.find((week) => week.weekStart === created)
    if (bucket) bucket.count += 1

    if (hasActivity) {
      const seen = lastSeen(user)
      if (seen !== null && now - seen <= 7 * DAY) active7d += 1
      if (seen !== null && now - seen <= 30 * DAY) active30d += 1
      const perCarnet: [CarnetKey, number | null | undefined][] = [
        ['recettes', user.recipes_7d],
        ['budget', user.transactions_7d],
        ['sport', user.workouts_7d],
      ]
      for (const [key, count] of perCarnet) {
        const items = Number(count ?? 0)
        if (items > 0) {
          carnets[key].users += 1
          carnets[key].items += items
        }
      }
    }
  }

  trialsEndingSoon.sort((a, b) => a.daysLeft - b.daysLeft)
  recentlyExpired.sort((a, b) => b.daysLeft - a.daysLeft)

  return {
    hasActivity,
    total: users.length,
    stages,
    mrr: Math.round(mrr * 100) / 100,
    payingAll,
    payingSingle,
    conversion: conversionBase ? converted / conversionBase : null,
    conversionBase,
    active7d: hasActivity ? active7d : null,
    active30d: hasActivity ? active30d : null,
    carnets: hasActivity ? carnets : null,
    signupsByWeek: signups,
    trialsEndingSoon,
    recentlyExpired,
  }
}
