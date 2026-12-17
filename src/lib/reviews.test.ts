import { describe, expect, it } from 'vitest'
import { formatReviewDate, normalizeReviews, shortenReview } from './reviews'

describe('normalizeReviews', () => {
  it('garde les avis complets et met un nom par défaut', () => {
    const reviews = normalizeReviews([
      { app: 'budget', rating: 5, message: '  Enfin clair ! ', public_name: ' Léa ', created_at: '2026-12-01T10:00:00Z' },
      { app: 'sport', rating: 9, message: 'Motivant au quotidien', public_name: null, created_at: null },
    ])
    expect(reviews).toEqual([
      { app: 'budget', rating: 5, message: 'Enfin clair !', name: 'Léa', date: '2026-12-01T10:00:00Z' },
      { app: 'sport', rating: null, message: 'Motivant au quotidien', name: 'Un utilisateur des Carnets', date: '' },
    ])
  })

  it('écarte les lignes inconnues ou vides', () => {
    expect(normalizeReviews(null)).toEqual([])
    expect(normalizeReviews([{ app: 'vitrine', message: 'Bonjour à tous' }, { app: 'recettes', message: ' ' }])).toEqual([])
  })
})

describe('shortenReview', () => {
  it('coupe à la fin d’un mot', () => {
    const text = 'Une appli très agréable à utiliser tous les jours'
    expect(shortenReview(text, 30)).toBe('Une appli très agréable à…')
    expect(shortenReview('Court', 30)).toBe('Court')
  })
})

describe('formatReviewDate', () => {
  it('affiche le mois et l’année', () => {
    expect(formatReviewDate('2026-12-15T12:00:00Z')).toBe('décembre 2026')
    expect(formatReviewDate('pas une date')).toBe('')
  })
})
