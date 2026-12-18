import { useState } from 'react'
import { ArrowRight, Check, Lock, Sparkles } from 'lucide-react'
import type { Session } from '@supabase/supabase-js'

import { BRAND, CARNETS, PRICING } from '../../config'
import {
  CHECKOUT,
  PRICES,
  buildCheckoutUrl,
  formatEuro,
  monthlyEquivalent,
  parseEuro,
} from '../../lib/subscription'
import { useSubscription } from '../../lib/useSubscription'
import TodayPanel from './TodayPanel'
import WeekRecap from './WeekRecap'
import { planGrantsCarnet, type CarnetId } from '../../lib/subscriptionService'
import ChloeBust from '../playful/ChloeBust'
import PlayfulToggle from '../playful/PlayfulToggle'

const DAY_MS = 24 * 60 * 60 * 1000
const TRIAL_DAYS = PRICING.trialDays
/** En dessous de ce nombre de jours, on prévient que l'essai se termine. */
const TRIAL_ENDING_DAYS = 3

type HubPageProps = {
  session: Session
}

export default function HubPage({ session }: HubPageProps) {
  const [yearly, setYearly] = useState(false)
  const { subscription, isPremium, portalUrl } = useSubscription(session)

  const user = session.user
  const plan = subscription?.plan ?? null

  // Essai gratuit (débloque tout) tant qu'on n'est pas abonné payant.
  const createdAt = user.created_at ? new Date(user.created_at) : null
  const trialEndsAt = createdAt
    ? new Date(createdAt.getTime() + TRIAL_DAYS * DAY_MS)
    : null
  const trialDaysLeft = trialEndsAt
    ? Math.max(0, Math.ceil((trialEndsAt.getTime() - Date.now()) / DAY_MS))
    : 0
  const trialActive = !isPremium && trialDaysLeft > 0
  const trialEnding = trialActive && trialDaysLeft <= TRIAL_ENDING_DAYS

  const hasAll = isPremium && (plan === 'all' || plan === null)
  const ownsSingle =
    isPremium && plan !== null && plan !== 'all'

  const checkout = (baseUrl: string) =>
    buildCheckoutUrl(baseUrl, { userId: user.id, email: user.email ?? undefined })

  const allCheckout = checkout(yearly ? CHECKOUT.all.yearly : CHECKOUT.all.monthly)
  const allPrice = yearly ? PRICES.all.yearly : PRICES.all.monthly
  const singlePrice = yearly ? PRICES.single.yearly : PRICES.single.monthly
  const period = yearly ? '/ an' : '/ mois'

  const isCarnetAccessible = (id: string) =>
    trialActive || (isPremium && planGrantsCarnet(plan, id as CarnetId))

  // État de l'abonnement (affichage).
  const planLabel =
    plan === 'recettes'
      ? 'Carnet de recettes'
      : plan === 'budget'
        ? 'Carnet de budget'
        : plan === 'sport'
          ? 'Carnet de sport'
          : 'Les Carnets'
  const isCancelled = subscription?.status === 'cancelled'
  const subEndsAt = subscription?.endsAt ? new Date(subscription.endsAt) : null
  // Une date déjà passée veut dire qu'elle n'a pas été rafraîchie (événement
  // « subscription_updated » non reçu) : on ne l'affiche pas plutôt que de
  // montrer une échéance périmée.
  const renewsAtDate = subscription?.renewsAt ? new Date(subscription.renewsAt) : null
  const subRenewsAt = renewsAtDate && renewsAtDate.getTime() > Date.now() ? renewsAtDate : null

  return (
    <div className="paper-grain min-h-screen">
      <div className="mx-auto max-w-6xl px-5 py-8 sm:py-12">
        {/* Barre haute */}
        <div className="flex items-center justify-between gap-3">
          <a href="#top" className="flex items-center gap-2.5">
            <img
              src={BRAND.logo}
              alt={BRAND.name}
              className="h-10 w-10 object-contain"
            />
            <span className="font-display text-lg font-black text-espresso">
              {BRAND.name}
            </span>
          </a>

          <a
            href="#top"
            className="rounded-full border border-bark bg-card px-4 py-2 text-sm font-bold text-cacao transition hover:bg-linen"
          >
            Retour au site
          </a>
        </div>

        {/* En-tête / statut */}
        <header className="relative mt-8 overflow-hidden rounded-[2rem] bg-bonbon p-7 shadow-card sm:p-9">
          {/* Chloé accueille dans l'espace abonné */}
          <ChloeBust className="absolute -bottom-2 right-4 h-32 w-auto sm:right-10 sm:h-44" />
          <p className="inline-flex -rotate-2 rounded-full bg-honey px-3 py-1 text-xs font-extrabold uppercase tracking-[0.12em] text-espresso shadow-sm">
            Mon espace
          </p>
          <h1 className="mt-3 pr-28 font-display text-3xl font-bold text-espresso sm:pr-48 sm:text-4xl">
            Vos carnets
          </h1>

          <p className="mt-3 max-w-2xl pr-28 text-base font-semibold leading-7 text-espresso sm:pr-48">
            {hasAll
              ? 'Votre abonnement complet débloque les trois carnets. Ouvrez celui que vous voulez.'
              : ownsSingle
                ? 'Vous avez débloqué un carnet. Ajoutez-en ou passez à l’offre complète.'
                : trialActive
                  ? `Essai gratuit en cours — ${trialDaysLeft} jour${
                      trialDaysLeft > 1 ? 's' : ''
                    } restant${trialDaysLeft > 1 ? 's' : ''}, tous les carnets inclus.`
                  : 'Votre essai est terminé. Choisissez un carnet, ou débloquez tout.'}
          </p>

          {isPremium ? (
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-sage-soft px-3 py-1.5 text-xs font-black text-sage-deep">
                Formule : {planLabel}
              </span>

              {isCancelled && subEndsAt ? (
                <span className="rounded-full bg-honey-soft px-3 py-1.5 text-xs font-black text-honey-deep">
                  Résilié — accès jusqu’au {formatDate(subEndsAt)}
                </span>
              ) : subRenewsAt ? (
                <span className="text-xs font-bold text-hazel">
                  Renouvellement le {formatDate(subRenewsAt)}
                </span>
              ) : null}

              {portalUrl ? (
                <a
                  href={portalUrl}
                  className="inline-flex items-center gap-2 rounded-full border border-bark bg-card px-5 py-2 text-sm font-bold text-cacao transition hover:bg-linen"
                >
                  Gérer mon abonnement
                </a>
              ) : null}
            </div>
          ) : null}
        </header>

        {trialEnding ? (
          <div className="mt-4 rounded-2xl bg-honey-soft px-4 py-3 text-sm font-semibold leading-6 text-espresso ring-1 ring-honey">
            <strong>
              ⏳ Plus que {trialDaysLeft} jour{trialDaysLeft > 1 ? 's' : ''} d’essai.
            </strong>{' '}
            Vos recettes, vos comptes et vos séances restent à vous : choisissez
            votre formule pour continuer sans interruption.{' '}
            {/* Pas de lien #ancre : la vitrine route sur le hash (#hub). */}
            <button
              type="button"
              onClick={() =>
                document.getElementById('offres')?.scrollIntoView({ behavior: 'smooth' })
              }
              className="font-black text-honey-deep underline"
            >
              Voir les offres
            </button>
          </div>
        ) : null}

        <TodayPanel isAccessible={isCarnetAccessible} />

        <WeekRecap isAccessible={isCarnetAccessible} />

        {/* Bascule mensuel / annuel */}
        {!hasAll ? (
          <div id="offres" className="mt-6 flex scroll-mt-24 items-center justify-center gap-3">
            <span
              className={`text-sm font-bold ${yearly ? 'text-hazel' : 'text-espresso'}`}
            >
              Mensuel
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={yearly}
              onClick={() => setYearly((v) => !v)}
              className={`relative h-7 w-12 rounded-full ring-1 transition ${
                yearly ? 'bg-terracotta ring-terracotta' : 'bg-linen ring-bark'
              }`}
              aria-label="Basculer entre tarif mensuel et annuel"
            >
              <span
                className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow-soft transition ${
                  yearly ? 'left-[1.4rem]' : 'left-0.5'
                }`}
              />
            </button>
            <span
              className={`text-sm font-bold ${yearly ? 'text-espresso' : 'text-hazel'}`}
            >
              Annuel
            </span>
            <span className="rounded-full bg-sage-soft px-2.5 py-1 text-xs font-black text-sage-deep">
              {PRICES.yearlySavings}
            </span>
          </div>
        ) : null}

        {/* Offre globale mise en avant (sauf si déjà tout débloqué) */}
        {!hasAll ? (
          <section className="relative mt-6 overflow-hidden rounded-[2rem] bg-espresso p-7 text-white shadow-lift sm:p-9">

            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-honey px-3 py-1.5 text-xs font-black text-espresso">
                  <Sparkles className="h-3.5 w-3.5" />
                  Meilleure offre
                </span>
                <h2 className="mt-3 font-display text-2xl font-black sm:text-3xl">
                  Tout débloquer — Les Carnets
                </h2>
                <p className="mt-2 max-w-xl text-sm leading-6 text-cream-100/80">
                  Les trois carnets réunis. À partir de 2 carnets, c’est déjà
                  moins cher que deux abonnements séparés — et le 3ᵉ est offert.
                </p>
              </div>

              <div className="shrink-0 text-center">
                <div className="flex items-end justify-center gap-1">
                  <span className="font-display text-4xl font-black">
                    {allPrice}
                  </span>
                  <span className="mb-1 text-sm font-semibold text-cream-100/80">
                    {period}
                  </span>
                </div>
                {yearly ? (
                  <p className="text-xs font-bold text-cream-100/80">
                    soit {monthlyEquivalent(PRICES.all.yearly)} / mois
                  </p>
                ) : null}

                <a
                  href={allCheckout || undefined}
                  className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-honey px-7 py-3 text-sm font-black text-espresso shadow-soft transition hover:-translate-y-0.5 ${
                    allCheckout ? '' : 'pointer-events-none opacity-60'
                  }`}
                >
                  {allCheckout ? 'Tout débloquer' : 'Bientôt disponible'}
                </a>
              </div>
            </div>
          </section>
        ) : null}

        {/* Cartes carnet */}
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
          {CARNETS.map((carnet) => {
            const accessible = isCarnetAccessible(carnet.id)
            const paidOwned =
              isPremium && planGrantsCarnet(plan, carnet.id as CarnetId)
            const singleCheckout = checkout(
              yearly
                ? CHECKOUT[carnet.id as CarnetId].yearly
                : CHECKOUT[carnet.id as CarnetId].monthly,
            )

            return (
              <article
                key={carnet.id}
                className="flex flex-col rounded-[2rem] bg-card p-6 shadow-card ring-1 ring-bark"
              >
                <div className="flex items-start justify-between gap-3">
                  <img
                    src={carnet.logo}
                    alt={carnet.name}
                    className="h-14 w-14 object-contain"
                  />
                  {paidOwned ? (
                    <span className="rounded-full bg-sage-soft px-3 py-1 text-xs font-black text-sage-deep">
                      Actif
                    </span>
                  ) : accessible ? (
                    <span className="rounded-full bg-honey-soft px-3 py-1 text-xs font-black text-honey-deep">
                      Inclus dans l’essai
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 rounded-full bg-linen px-3 py-1 text-xs font-black text-hazel">
                      <Lock className="h-3 w-3" /> Verrouillé
                    </span>
                  )}
                </div>

                <h3 className="mt-4 font-display text-xl font-black text-espresso">
                  {carnet.name}
                </h3>
                <p className="mt-1 text-sm text-hazel">{carnet.tagline}</p>

                <ul className="mt-4 space-y-2">
                  {carnet.highlights.slice(0, 3).map((h) => (
                    <li
                      key={h}
                      className="flex items-start gap-2 text-sm leading-6 text-cacao"
                    >
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-sage-deep" />
                      {h}
                    </li>
                  ))}
                </ul>

                <div className="mt-auto pt-6">
                  {accessible ? (
                    <a
                      href={carnet.url ?? '#'}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-bonbon shadow-sm px-5 py-3 text-sm font-black text-espresso transition hover:-translate-y-0.5"
                    >
                      Ouvrir <ArrowRight className="h-4 w-4" />
                    </a>
                  ) : (
                    <>
                      <div className="mb-3 flex items-end gap-1">
                        <span className="font-display text-2xl font-black text-espresso">
                          {singlePrice}
                        </span>
                        <span className="mb-0.5 text-xs font-semibold text-hazel">
                          {period}
                        </span>
                      </div>
                      {yearly ? (
                        <p className="-mt-2 mb-3 text-xs font-bold text-hazel">
                          soit {monthlyEquivalent(PRICES.single.yearly)} / mois
                        </p>
                      ) : null}
                      <a
                        href={singleCheckout || undefined}
                        className={`inline-flex w-full items-center justify-center gap-2 rounded-full border border-terracotta/30 bg-terracotta-soft px-5 py-3 text-sm font-black text-terracotta-deep transition hover:-translate-y-0.5 hover:bg-terracotta hover:text-white ${
                          singleCheckout ? '' : 'pointer-events-none opacity-60'
                        }`}
                      >
                        {singleCheckout ? 'Débloquer ce carnet' : 'Bientôt'}
                      </a>
                    </>
                  )}
                </div>
              </article>
            )
          })}
        </div>

        {/* Nudge : possède 1 carnet seul → pousse au global */}
        {ownsSingle ? (
          <section className="mt-6 rounded-[2rem] border border-terracotta/25 bg-terracotta-soft/60 p-6 text-center sm:p-7">
            <p className="font-display text-lg font-black text-espresso">
              Besoin d’un 2ᵉ carnet ?
            </p>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-cacao">
              Deux carnets à l’unité coûtent{' '}
              {formatEuro(parseEuro(PRICES.single.monthly) * 2)} — l’offre complète est à{' '}
              {PRICES.all.monthly}/mois et débloque les trois. Passez au global,
              c’est tout bénéfice.
            </p>
            <a
              href={allCheckout || undefined}
              className={`mt-4 inline-flex items-center justify-center gap-2 rounded-full bg-espresso px-6 py-3 text-sm font-black text-white transition hover:-translate-y-0.5 ${
                allCheckout ? '' : 'pointer-events-none opacity-60'
              }`}
            >
              Passer à l’offre complète
            </a>
          </section>
        ) : null}

        {/* Réassurance */}
        {!hasAll ? (
          <p className="mt-6 text-center text-sm font-semibold text-hazel">
            Sans engagement · résiliable à tout moment · paiement sécurisé · vos données restent à vous
          </p>
        ) : null}

        <div className="mt-8">
          <PlayfulToggle />
        </div>
      </div>
    </div>
  )
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}
