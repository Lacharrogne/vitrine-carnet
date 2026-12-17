import { describe, expect, it } from 'vitest'
import {
  buildWeekHeadline,
  countCookedThisWeek,
  getTrend,
  getWeekBounds,
  summarizeSpending,
  summarizeWorkouts,
} from './weekly'

// Jeudi 17 décembre 2026, 15 h (heure locale).
const now = new Date(2026, 11, 17, 15, 0)
const bounds = getWeekBounds(now)

describe('getWeekBounds', () => {
  it('compare lundi → aujourd’hui à la même portion de la semaine dernière', () => {
    expect(bounds).toEqual({
      thisStart: '2026-12-14',
      today: '2026-12-17',
      lastStart: '2026-12-07',
      lastEnd: '2026-12-10',
    })
  })

  it('un dimanche appartient à la semaine commencée le lundi précédent', () => {
    expect(getWeekBounds(new Date(2026, 11, 20)).thisStart).toBe('2026-12-14')
  })

  it('un lundi ne compare qu’avec le lundi précédent', () => {
    const monday = getWeekBounds(new Date(2026, 11, 14))
    expect(monday.thisStart).toBe('2026-12-14')
    expect(monday.lastStart).toBe('2026-12-07')
    expect(monday.lastEnd).toBe('2026-12-07')
  })
})

describe('getTrend', () => {
  it('donne le sens et le pourcentage arrondi', () => {
    expect(getTrend(120, 100)).toEqual({ direction: 'up', percent: 20 })
    expect(getTrend(75, 100)).toEqual({ direction: 'down', percent: 25 })
  })

  it('considère un écart de moins de 5 % comme stable', () => {
    expect(getTrend(103, 100)).toEqual({ direction: 'same', percent: 0 })
  })

  it('ne divise jamais par zéro', () => {
    expect(getTrend(50, 0)).toEqual({ direction: 'up', percent: 0 })
    expect(getTrend(0, 0)).toEqual({ direction: 'same', percent: 0 })
  })
})

describe('summarizeSpending', () => {
  it('sépare les deux semaines, ignore l’épargne et trouve la catégorie principale', () => {
    const summary = summarizeSpending(
      [
        { amount: 40.1, date: '2026-12-14', category: 'groceries' },
        { amount: '20.2', date: '2026-12-16', category: 'groceries' },
        { amount: -35, date: '2026-12-17', category: 'restaurant' },
        { amount: 500, date: '2026-12-15', category: 'savings' },
        { amount: 30, date: '2026-12-09', category: 'transport' },
        // Vendredi dernier : hors de la portion comparable.
        { amount: 99, date: '2026-12-11', category: 'leisure' },
      ],
      bounds,
    )
    expect(summary.thisWeek).toBe(95.3)
    expect(summary.lastWeek).toBe(30)
    expect(summary.topCategory).toEqual({ id: 'groceries', label: 'Courses', amount: 60.3 })
  })

  it('renvoie zéro et aucune catégorie sans dépense', () => {
    expect(summarizeSpending([], bounds)).toEqual({ thisWeek: 0, lastWeek: 0, topCategory: null })
  })
})

describe('summarizeWorkouts', () => {
  it('compte séances et minutes pour chaque semaine', () => {
    expect(
      summarizeWorkouts(
        [
          { date: '2026-12-15', duration_minutes: 45 },
          { date: '2026-12-17', duration_minutes: 30 },
          { date: '2026-12-08', duration_minutes: 60 },
          { date: '2026-12-12', duration_minutes: 90 },
        ],
        bounds,
      ),
    ).toEqual({ sessions: 2, minutes: 75, lastSessions: 1, lastMinutes: 60 })
  })
})

describe('countCookedThisWeek', () => {
  it('ne garde que les recettes cuisinées depuis lundi', () => {
    expect(
      countCookedThisWeek(
        [
          { last_cooked_at: new Date(2026, 11, 14, 19, 30).toISOString() },
          { last_cooked_at: new Date(2026, 11, 17, 12, 0).toISOString() },
          { last_cooked_at: new Date(2026, 11, 13, 20, 0).toISOString() },
          { last_cooked_at: null },
          { last_cooked_at: 'pas une date' },
        ],
        bounds,
      ),
    ).toBe(2)
  })
})

describe('buildWeekHeadline', () => {
  it('met en avant le sport en progrès en priorité', () => {
    expect(
      buildWeekHeadline({
        sport: { sessions: 3, minutes: 120, lastSessions: 1, lastMinutes: 40 },
        budget: { thisWeek: 50, lastWeek: 100, topCategory: null },
        kitchen: null,
      }),
    ).toContain('3 séances')
  })

  it('salue des dépenses en baisse', () => {
    expect(
      buildWeekHeadline({
        sport: null,
        budget: { thisWeek: 50, lastWeek: 100, topCategory: null },
        kitchen: null,
      }),
    ).toContain('en baisse')
  })

  it('reste encourageant quand tout est vide', () => {
    expect(buildWeekHeadline({ sport: null, budget: null, kitchen: null })).toContain(
      'Une nouvelle semaine commence',
    )
  })
})
