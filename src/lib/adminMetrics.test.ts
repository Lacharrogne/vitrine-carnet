import { describe, expect, it } from 'vitest'
import { computeInsights, monthlyPrice, userStage, weekStart, type UserActivity } from './adminMetrics'

// Jeudi 17 décembre 2026, 15 h (heure locale).
const now = new Date(2026, 11, 17, 15, 0).getTime()
const daysAgo = (days: number) => new Date(now - days * 24 * 60 * 60 * 1000).toISOString()

const user = (over: Partial<UserActivity>): UserActivity => ({
  user_id: Math.random().toString(36),
  email: 'x@exemple.fr',
  created_at: daysAgo(30),
  sub_status: 'none',
  sub_source: '—',
  ...over,
})

describe('userStage', () => {
  it('classe chaque compte selon son abonnement et son essai', () => {
    expect(userStage(user({ sub_source: 'comp', sub_status: 'active' }), now)).toBe('comp')
    expect(userStage(user({ sub_status: 'active', sub_source: 'lemonsqueezy' }), now)).toBe('paying')
    expect(userStage(user({ sub_status: 'past_due', sub_source: 'lemonsqueezy' }), now)).toBe('at_risk')
    expect(userStage(user({ sub_status: 'cancelled', ends_at: daysAgo(-5) }), now)).toBe('cancelling')
    expect(userStage(user({ sub_status: 'cancelled', ends_at: daysAgo(5) }), now)).toBe('churned')
    expect(userStage(user({ created_at: daysAgo(3) }), now)).toBe('trial')
    expect(userStage(user({}), now)).toBe('trial_over')
  })

  it('ne compte pas un essai Lemon Squeezy comme un client payant', () => {
    expect(userStage(user({ sub_status: 'on_trial', created_at: daysAgo(2) }), now)).toBe('trial')
    expect(userStage(user({ sub_status: 'on_trial' }), now)).toBe('trial_over')
  })
})

describe('monthlyPrice', () => {
  it('distingue la suite et le carnet seul', () => {
    expect(monthlyPrice('all')).toBe(3.99)
    expect(monthlyPrice(null)).toBe(3.99)
    expect(monthlyPrice('budget')).toBe(2.49)
  })
})

describe('computeInsights', () => {
  const users = [
    user({ email: 'suite@x.fr', sub_status: 'active', sub_source: 'lemonsqueezy', plan: 'all', last_sign_in_at: daysAgo(1), recipes_7d: 3 }),
    user({ email: 'seul@x.fr', sub_status: 'active', sub_source: 'lemonsqueezy', plan: 'sport', last_sign_in_at: daysAgo(20), workouts_7d: 2, workouts_last_at: daysAgo(2) }),
    user({ email: 'offert@x.fr', sub_status: 'active', sub_source: 'comp', last_sign_in_at: daysAgo(40) }),
    user({ email: 'bientot@x.fr', created_at: daysAgo(12), last_sign_in_at: daysAgo(0), transactions_7d: 5 }),
    user({ email: 'debut@x.fr', created_at: daysAgo(1), last_sign_in_at: daysAgo(1) }),
    user({ email: 'fini@x.fr', created_at: daysAgo(17), last_sign_in_at: daysAgo(16) }),
    user({ email: 'vieux@x.fr', created_at: daysAgo(60), last_sign_in_at: daysAgo(59) }),
  ]
  const insights = computeInsights(users, now)

  it('calcule le revenu mensuel par formule', () => {
    expect(insights.mrr).toBe(6.48)
    expect(insights.payingAll).toBe(1)
    expect(insights.payingSingle).toBe(1)
    expect(insights.stages.comp).toBe(1)
    expect(insights.stages.trial).toBe(2)
  })

  it('calcule la conversion sur les essais terminés, hors accès offerts', () => {
    expect(insights.conversionBase).toBe(4)
    expect(insights.conversion).toBe(0.5)
  })

  it('compte les actifs par connexion ou par ajout', () => {
    expect(insights.active7d).toBe(4)
    expect(insights.active30d).toBe(5)
    expect(insights.carnets).toEqual({
      recettes: { users: 1, items: 3 },
      budget: { users: 1, items: 5 },
      sport: { users: 1, items: 2 },
    })
  })

  it('signale les essais qui finissent et ceux qui viennent de finir', () => {
    expect(insights.trialsEndingSoon).toEqual([{ email: 'bientot@x.fr', daysLeft: 2 }])
    expect(insights.recentlyExpired).toEqual([{ email: 'fini@x.fr', daysLeft: -3 }])
  })

  it('range les inscriptions par semaine, la courante en dernier', () => {
    expect(insights.signupsByWeek).toHaveLength(8)
    expect(insights.signupsByWeek[7].weekStart).toBe(weekStart(now))
    expect(insights.signupsByWeek[7].count).toBe(1)
    expect(insights.signupsByWeek.reduce((total, week) => total + week.count, 0)).toBe(6)
  })

  it('sans la migration 0024, ne prétend pas connaître l’activité', () => {
    const fallback = computeInsights([user({ sub_status: 'active', sub_source: 'lemonsqueezy' })], now)
    expect(fallback.hasActivity).toBe(false)
    expect(fallback.active7d).toBeNull()
    expect(fallback.carnets).toBeNull()
    expect(fallback.mrr).toBe(3.99)
  })
})
