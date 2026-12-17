/**
 * « Ma semaine » : petit bilan hebdomadaire des trois carnets, dans le Hub.
 *
 * Toute la logique de calcul est ici, pure et testée (`weekly.test.ts`).
 * Le chargement (`loadWeek`) ne fait que LIRE les tables des carnets
 * (RLS : chacun ne voit que ses lignes) ; si un carnet échoue, son bloc
 * vaut `null` et l'écran propose d'ouvrir le carnet, jamais un chiffre faux.
 *
 * Comparaison équitable : la semaine en cours (lundi → aujourd'hui) est
 * comparée à la MÊME portion de la semaine dernière (lundi → même jour).
 */

import { supabase } from './supabase'

export type WeekBounds = {
  /** Lundi de la semaine en cours (AAAA-MM-JJ). */
  thisStart: string
  /** Aujourd'hui. */
  today: string
  /** Lundi de la semaine dernière. */
  lastStart: string
  /** Même jour de la semaine, la semaine dernière. */
  lastEnd: string
}

export type Trend = { direction: 'up' | 'down' | 'same'; percent: number }

export type SpendingSummary = {
  thisWeek: number
  lastWeek: number
  topCategory: { id: string; label: string; amount: number } | null
}

export type WorkoutSummary = {
  sessions: number
  minutes: number
  lastSessions: number
  lastMinutes: number
}

export type KitchenSummary = {
  /** Recettes différentes cuisinées depuis lundi. */
  cooked: number
  /** Repas posés dans le planning de la semaine. */
  planned: number
}

export type WeekData = {
  bounds: WeekBounds
  budget: SpendingSummary | null
  sport: WorkoutSummary | null
  kitchen: KitchenSummary | null
}

/** Catégories du carnet de budget (libellés affichés). */
export const CATEGORY_LABELS: Record<string, string> = {
  groceries: 'Courses',
  housing: 'Logement',
  transport: 'Transport',
  leisure: 'Loisirs',
  health: 'Santé',
  subscriptions: 'Abonnements',
  restaurant: 'Restaurants',
  shopping: 'Shopping',
  debt: 'Dettes',
  other: 'Autre',
}

/** L'épargne et les investissements ne sont pas de la consommation. */
const NOT_SPENDING = new Set(['savings', 'investment', 'salary'])

function isoDate(date: Date) {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function getWeekBounds(now: Date = new Date()): WeekBounds {
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
  const lastMonday = new Date(monday)
  lastMonday.setDate(monday.getDate() - 7)
  const sameDayLastWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7)
  return {
    thisStart: isoDate(monday),
    today: isoDate(now),
    lastStart: isoDate(lastMonday),
    lastEnd: isoDate(sameDayLastWeek),
  }
}

const inRange = (date: string, start: string, end: string) => date >= start && date <= end

/** Évolution en pourcentage, arrondie ; « same » sous 5 % d'écart. */
export function getTrend(current: number, previous: number): Trend {
  if (previous <= 0) {
    return { direction: current > 0 ? 'up' : 'same', percent: 0 }
  }
  const percent = Math.round(((current - previous) / previous) * 100)
  if (Math.abs(percent) < 5) return { direction: 'same', percent: 0 }
  return { direction: percent > 0 ? 'up' : 'down', percent: Math.abs(percent) }
}

export function summarizeSpending(
  rows: { amount: number | string; date: string; category: string | null }[],
  bounds: WeekBounds,
): SpendingSummary {
  let thisWeek = 0
  let lastWeek = 0
  const byCategory = new Map<string, number>()

  for (const row of rows) {
    const category = row.category ?? 'other'
    if (NOT_SPENDING.has(category)) continue
    const amount = Math.abs(Number(row.amount)) || 0
    if (inRange(row.date, bounds.thisStart, bounds.today)) {
      thisWeek += amount
      byCategory.set(category, (byCategory.get(category) ?? 0) + amount)
    } else if (inRange(row.date, bounds.lastStart, bounds.lastEnd)) {
      lastWeek += amount
    }
  }

  let topCategory: SpendingSummary['topCategory'] = null
  for (const [id, amount] of byCategory) {
    if (!topCategory || amount > topCategory.amount) {
      topCategory = { id, label: CATEGORY_LABELS[id] ?? 'Autre', amount }
    }
  }

  // Arrondi au centime : évite les 12,300000001 € des additions flottantes.
  const cents = (value: number) => Math.round(value * 100) / 100
  return {
    thisWeek: cents(thisWeek),
    lastWeek: cents(lastWeek),
    topCategory: topCategory ? { ...topCategory, amount: cents(topCategory.amount) } : null,
  }
}

export function summarizeWorkouts(
  rows: { date: string; duration_minutes: number | null }[],
  bounds: WeekBounds,
): WorkoutSummary {
  const summary: WorkoutSummary = { sessions: 0, minutes: 0, lastSessions: 0, lastMinutes: 0 }
  for (const row of rows) {
    const minutes = Math.max(0, Number(row.duration_minutes) || 0)
    if (inRange(row.date, bounds.thisStart, bounds.today)) {
      summary.sessions += 1
      summary.minutes += minutes
    } else if (inRange(row.date, bounds.lastStart, bounds.lastEnd)) {
      summary.lastSessions += 1
      summary.lastMinutes += minutes
    }
  }
  return summary
}

/** `last_cooked_at` est un horodatage : on compare sa date locale au lundi. */
export function countCookedThisWeek(rows: { last_cooked_at: string | null }[], bounds: WeekBounds) {
  return rows.filter((row) => {
    if (!row.last_cooked_at) return false
    const date = new Date(row.last_cooked_at)
    if (Number.isNaN(date.getTime())) return false
    return inRange(isoDate(date), bounds.thisStart, bounds.today)
  }).length
}

/**
 * La phrase de Chloé en tête du bilan : on met en avant le meilleur signal
 * de la semaine, sans jamais culpabiliser.
 */
export function buildWeekHeadline(data: Pick<WeekData, 'budget' | 'sport' | 'kitchen'>): string {
  const { budget, sport, kitchen } = data

  if (sport && sport.sessions > sport.lastSessions && sport.sessions >= 2) {
    return `Belle semaine sportive : ${sport.sessions} séances, c’est mieux que la semaine dernière !`
  }
  if (budget && budget.lastWeek > 0 && getTrend(budget.thisWeek, budget.lastWeek).direction === 'down') {
    return 'Vos dépenses sont en baisse par rapport à la semaine dernière. Bravo !'
  }
  if (kitchen && kitchen.cooked >= 3) {
    return `${kitchen.cooked} recettes cuisinées depuis lundi : votre carnet de recettes tourne à plein !`
  }
  if (sport && sport.sessions > 0) {
    return `${sport.sessions === 1 ? 'Une séance' : `${sport.sessions} séances`} au compteur cette semaine, continuez comme ça !`
  }
  if (kitchen && kitchen.planned > 0) {
    return 'Vos repas sont planifiés : une semaine plus sereine en perspective.'
  }
  return 'Une nouvelle semaine commence : notez une dépense, une séance ou un repas pour la remplir.'
}

function client() {
  if (!supabase) throw new Error('Supabase non configuré')
  return supabase
}

async function loadBudget(bounds: WeekBounds) {
  const { data, error } = await client()
    .from('transactions')
    .select('amount, date, category')
    .eq('type', 'expense')
    .gte('date', bounds.lastStart)
    .lte('date', bounds.today)
  if (error) throw error
  return summarizeSpending(data ?? [], bounds)
}

async function loadSport(bounds: WeekBounds) {
  const { data, error } = await client()
    .from('workouts')
    .select('date, duration_minutes')
    .gte('date', bounds.lastStart)
    .lte('date', bounds.today)
  if (error) throw error
  return summarizeWorkouts(data ?? [], bounds)
}

async function loadKitchen(bounds: WeekBounds) {
  const [cooked, planned] = await Promise.all([
    client()
      .from('cooking_history')
      .select('last_cooked_at')
      .gte('last_cooked_at', `${bounds.lastStart}T00:00:00`),
    client().from('meal_plan_entries').select('day_key', { count: 'exact', head: true }),
  ])
  if (cooked.error) throw cooked.error
  if (planned.error) throw planned.error
  return { cooked: countCookedThisWeek(cooked.data ?? [], bounds), planned: planned.count ?? 0 }
}

export async function loadWeek(now: Date = new Date()): Promise<WeekData> {
  const bounds = getWeekBounds(now)
  const [budget, sport, kitchen] = await Promise.allSettled([
    loadBudget(bounds),
    loadSport(bounds),
    loadKitchen(bounds),
  ])
  return {
    bounds,
    budget: budget.status === 'fulfilled' ? budget.value : null,
    sport: sport.status === 'fulfilled' ? sport.value : null,
    kitchen: kitchen.status === 'fulfilled' ? kitchen.value : null,
  }
}
