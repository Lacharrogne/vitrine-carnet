import { useEffect, useState } from 'react'

import { CARNETS } from '../config'
import { formatReviewDate, loadPublicReviews, type PublicReview } from '../lib/reviews'
import SectionHeader from './SectionHeader'

/**
 * « Ils en parlent » : de vrais avis, envoyés depuis la page « Avis » des
 * carnets. Seuls ceux dont l'auteur a accepté la publication, puis choisis
 * par l'équipe, apparaissent (voir `src/lib/reviews.ts`).
 *
 * Tant qu'aucun avis n'est publié — ou si la base ne répond pas — la section
 * ne s'affiche pas du tout : jamais de faux témoignage pour remplir.
 */

const BADGE: Record<PublicReview['app'], string> = {
  recettes: 'bg-terracotta-soft text-terracotta-deep',
  budget: 'bg-sage-soft text-sage-deep',
  sport: 'bg-azure-soft text-azure-deep',
}

export default function Reviews() {
  const [reviews, setReviews] = useState<PublicReview[]>([])

  useEffect(() => {
    let alive = true
    void loadPublicReviews(6).then((rows) => {
      if (alive) setReviews(rows)
    })
    return () => {
      alive = false
    }
  }, [])

  if (reviews.length === 0) return null

  return (
    <section id="avis" className="scroll-mt-20">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
        <SectionHeader
          centered
          eyebrow="Ils en parlent"
          title="Ce qu’en disent celles et ceux qui les utilisent"
        />

        <ul className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {reviews.map((review, index) => {
            const carnet = CARNETS.find((item) => item.id === review.app)
            const date = formatReviewDate(review.date)
            return (
              <li
                key={`${review.date}-${index}`}
                className="flex flex-col rounded-card bg-card p-6 shadow-md ring-1 ring-bark"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-black ${BADGE[review.app]}`}>
                    {carnet && (
                      <img src={carnet.logo} alt="" width={20} height={20} className="h-5 w-5 rounded-full" loading="lazy" />
                    )}
                    {carnet?.name ?? review.app}
                  </span>
                  {review.rating !== null && (
                    <span className="text-sm font-black text-honey-deep" role="img" aria-label={`${review.rating} sur 5`}>
                      {'★'.repeat(review.rating)}
                      <span className="text-honey-deep/30">{'★'.repeat(5 - review.rating)}</span>
                    </span>
                  )}
                </div>

                <blockquote className="mt-4 flex-1 break-words text-base leading-7 text-espresso">
                  « {review.message} »
                </blockquote>

                <p className="mt-4 text-sm font-bold text-cacao">
                  {review.name}
                  {date && <span className="font-semibold text-hazel"> · {date}</span>}
                </p>
              </li>
            )
          })}
        </ul>

        <p className="mx-auto mt-6 max-w-2xl text-center text-xs font-semibold text-hazel">
          Avis envoyés depuis les carnets, publiés avec l’accord de leur auteur et choisis par l’équipe.
        </p>
      </div>
    </section>
  )
}
