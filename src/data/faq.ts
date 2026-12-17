import { PRICING } from '../config'

/**
 * Questions fréquentes de la page d'accueil.
 *
 * Source unique : la section `Faq` les affiche, et `vite.config.ts` les
 * reprend telles quelles dans le balisage FAQPage (JSON-LD) de `index.html`
 * pour les moteurs de recherche. Texte brut uniquement (pas de HTML).
 */
export type FaqItem = { question: string; answer: string }

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'Qu’est-ce que Les Carnets ?',
    answer:
      'Une famille de trois applications pour le quotidien : le Carnet de recettes (recettes, planning des repas, liste de courses), le Carnet de budget (comptes, enveloppes, objectifs d’épargne) et le Carnet de sport (séances, planning, progression). Elles partagent le même esprit simple et chaleureux.',
  },
  {
    question: 'Faut-il un compte par carnet ?',
    answer:
      'Non : un seul compte suffit pour les trois carnets. Une fois connecté sur l’un, vous l’êtes sur les autres, et votre abonnement se gère au même endroit, dans votre espace « Les Carnets ».',
  },
  {
    question: 'Combien ça coûte ?',
    answer: `Chaque carnet commence par ${PRICING.trialDays} jours d’essai gratuit, avec toutes les fonctionnalités et sans carte bancaire. Ensuite, la suite complète coûte ${PRICING.premium.priceMonthly} par mois (ou ${PRICING.premium.priceYearly} par an, ${PRICING.premium.yearlySavings}), et un carnet seul ${PRICING.single.priceMonthly} par mois.`,
  },
  {
    question: 'Puis-je annuler à tout moment ?',
    answer:
      'Oui, sans engagement ni frais : l’abonnement se résilie en quelques clics depuis votre espace, et reste actif jusqu’à la fin de la période déjà payée. L’essai gratuit ne vous engage à rien.',
  },
  {
    question: 'Mes données sont-elles privées ?',
    answer:
      'Oui. Vos données ne sont visibles que par vous et les personnes que vous invitez (par exemple pour un budget à deux). Pas de publicité, aucune revente de données, et les polices du site sont hébergées chez nous plutôt que chez un tiers.',
  },
  {
    question: 'Ça marche sur téléphone ?',
    answer:
      'Oui. Les carnets fonctionnent dans le navigateur, sur téléphone, tablette et ordinateur. Vous pouvez aussi les ajouter à l’écran d’accueil de votre téléphone pour les ouvrir comme une application, sans passer par un magasin d’applications.',
  },
  {
    question: 'Les carnets se parlent-ils entre eux ?',
    answer:
      'Oui, quand c’est utile : la liste de courses des recettes peut devenir une dépense dans le budget, et après une séance de sport, le carnet de recettes vous propose des plats riches en protéines. Chaque carnet reste utilisable seul.',
  },
  {
    question: 'Comment donner mon avis ou signaler un problème ?',
    answer:
      'Chaque carnet a une page « Avis » : un bug, une idée ou un coup de cœur, chaque message est lu. Si vous l’acceptez, votre avis peut aussi apparaître sur ce site, avec le prénom ou pseudo de votre choix.',
  },
]
