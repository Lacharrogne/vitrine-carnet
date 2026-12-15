import { supabase } from './supabase'

/**
 * Écran « Aujourd'hui » du Hub : un coup d'œil sur les trois carnets.
 *
 * LECTURE SEULE des tables des carnets (RLS : chacun ne lit que ses lignes).
 * Chaque bloc est chargé indépendamment : si l'un échoue, les autres
 * s'affichent quand même, et le bloc en échec propose simplement d'ouvrir
 * son carnet — jamais un chiffre faux.
 */

const DAY_KEYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const
const MEAL_ORDER = ['breakfast', 'lunch', 'snack', 'dinner', 'dessert'] as const

export const MEAL_LABELS: Record<string, string> = {
  breakfast: 'Petit déjeuner',
  lunch: 'Déjeuner',
  snack: 'Goûter',
  dinner: 'Dîner',
  dessert: 'Dessert',
}

function isoDate(date: Date) {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function getTodayKeys(now: Date = new Date()) {
  const monday = new Date(now)
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7))
  return {
    today: isoDate(now),
    dayKey: DAY_KEYS[now.getDay()],
    monthStart: isoDate(new Date(now.getFullYear(), now.getMonth(), 1)),
    weekStart: isoDate(monday),
  }
}

export type TodayMeal = { mealKey: string; recipeId: number; title: string }
export type NextSession = { title: string; date: string; duration: number }
export type TodayData = {
  meals: TodayMeal[] | null
  sport: { next: NextSession | null; weekCount: number } | null
  budget: { monthSpent: number; todaySpent: number } | null
}

function client() {
  if (!supabase) throw new Error('Supabase non configuré')
  return supabase
}

async function loadMeals(dayKey: string): Promise<TodayMeal[]> {
  const { data, error } = await client()
    .from('meal_plan_entries')
    .select('meal_key, recipe:recipes(id, title)')
    .eq('day_key', dayKey)
  if (error) throw error

  type Row = { meal_key: string; recipe: { id: number; title: string } | { id: number; title: string }[] | null }
  return ((data ?? []) as Row[])
    .flatMap((row) => {
      const recipe = Array.isArray(row.recipe) ? row.recipe[0] : row.recipe
      return recipe ? [{ mealKey: row.meal_key, recipeId: recipe.id, title: recipe.title }] : []
    })
    .sort(
      (a, b) =>
        MEAL_ORDER.indexOf(a.mealKey as (typeof MEAL_ORDER)[number]) -
        MEAL_ORDER.indexOf(b.mealKey as (typeof MEAL_ORDER)[number]),
    )
}

async function loadSport(today: string, weekStart: string) {
  const [planned, done] = await Promise.all([
    client()
      .from('planned_workouts')
      .select('title, date, duration')
      .gte('date', today)
      .order('date', { ascending: true })
      .limit(1),
    client()
      .from('workouts')
      .select('id', { count: 'exact', head: true })
      .gte('date', weekStart)
      .lte('date', today),
  ])
  if (planned.error) throw planned.error
  if (done.error) throw done.error
  const next = (planned.data?.[0] as NextSession | undefined) ?? null
  return { next, weekCount: done.count ?? 0 }
}

async function loadBudget(monthStart: string, today: string) {
  const { data, error } = await client()
    .from('transactions')
    .select('amount, date')
    .eq('type', 'expense')
    .gte('date', monthStart)
    .lte('date', today)
  if (error) throw error

  let monthSpent = 0
  let todaySpent = 0
  for (const row of (data ?? []) as { amount: number | string; date: string }[]) {
    const amount = Math.abs(Number(row.amount)) || 0
    monthSpent += amount
    if (row.date === today) todaySpent += amount
  }
  return { monthSpent, todaySpent }
}

export async function loadToday(now: Date = new Date()): Promise<TodayData> {
  const keys = getTodayKeys(now)
  const [meals, sport, budget] = await Promise.allSettled([
    loadMeals(keys.dayKey),
    loadSport(keys.today, keys.weekStart),
    loadBudget(keys.monthStart, keys.today),
  ])
  return {
    meals: meals.status === 'fulfilled' ? meals.value : null,
    sport: sport.status === 'fulfilled' ? sport.value : null,
    budget: budget.status === 'fulfilled' ? budget.value : null,
  }
}
