# Les Carnets — Architecture de l'écosystème

Document de référence pour tout l'écosystème « Carnet ». À lire avant de
travailler sur n'importe lequel des dépôts, pour comprendre le socle partagé et
respecter les conventions communes.

> Établi le 3 septembre 2026 à partir du code des quatre dépôts. À réviser au
> fil des évolutions.

## Vue d'ensemble

Quatre applications React qui partagent **un seul compte**, **un seul
abonnement** et une même identité « papier premium ». Chaque app est un dépôt
autonome, déployé sur son propre sous-domaine.

| Dépôt | Rôle | Domaine | Couleur / thème |
|---|---|---|---|
| `Carnet-de-recettes` | Recettes, planning, courses | recettes.lescarnets.app | Tomate #FF5B3A |
| `Carnet-de-budget` | Finances personnelles | budget.lescarnets.app | Pomme #2BC07E |
| `Carnet-de-sport` | Entraînement & progrès | sport.lescarnets.app | Électrique #4361FF |
| `vitrine-carnet` | Vitrine + Hub + admin + **SQL centrales** | lescarnets.app | Bonbon #FF8AC8 |

**Identité commune « Pop autocollant »** (depuis décembre 2026) : tous les
carnets sont clairs. Fond Crème #FFF6E9, Encre #22183A pour le texte, les
contours et les ombres pleines décalées, Soleil #FFCC33 pour les réussites,
titres Fredoka + texte Nunito, aucun dégradé. Chaque app porte ces valeurs
dans les jetons `@theme` de son `src/index.css`. La mascotte Chloé (dessin
vectoriel, une tenue par carnet) signe les logos et apparaît dans l'accueil
de chaque carnet : `public/chloe-buste.svg` dans chaque dépôt.

**Animations ludiques** (communes aux 4 apps, copiées à l'identique) :
`src/lib/playful.ts` et `src/components/playful/`. Chloé sautille au survol
(`ChloeBust`) et surgit au-dessus du pied de page (`ChloePeek`). Les emoji
jaillissent au clic sur tout élément `data-burst="🍓,🧁"`, ou via
`burstAtCenter()` après un enregistrement. Pour une vraie réussite (objectif
atteint, série, palier), `celebrate({ title, message, emojis })` fait surgir
Chloé en bas de l'écran via `CelebrationHost` (monté une fois dans `main.tsx`) ;
le choix de ce qui mérite une fête reste dans chaque carnet, en logique pure
testée. Le réglage « Animations ludiques »
(clé locale `lescarnets-playful`) est activé par défaut. « Réduire les
animations » du système coupe tout. Aucun son.

**Stack commune** : React 19 · TypeScript · Vite · Tailwind CSS v4 (tokens
`@theme` par app) · Supabase (Postgres + Auth + Storage) · hébergement Vercel.

## Backend partagé (projet Supabase « Les Carnets »)

Un **unique** projet Supabase sert les quatre apps. Ses migrations « socle »
vivent dans **`vitrine-carnet/supabase/migrations/`** (identité + facturation,
puis schémas `recettes` / `budget` / `sport` et leurs imports, console admin,
etc.). Chaque carnet garde en plus quelques migrations locales.

Tables centrales (`public`) :

- **`profiles`** — `user_id`, `username`, `avatar_url`, `bio`, `role`
  (`user` / `admin`). Créé automatiquement à l'inscription (trigger
  `handle_new_user`). RLS : lecture publique, écriture de sa propre ligne ;
  `role` non modifiable par `authenticated` (anti-escalade).
- **`subscriptions`** — `user_id`, `status`, `plan`, `source`, dates
  (`renews_at`, `ends_at`), URLs portail client. Écrite par le **webhook Lemon
  Squeezy** en `service_role` (contourne la RLS) ; chacun ne lit que sa ligne.
  Le webhook (`supabase/functions/ls-webhook`) doit être abonné, côté Lemon
  Squeezy, à `subscription_created`, `subscription_updated`,
  `subscription_cancelled`, `subscription_resumed` et `subscription_expired` :
  sans `subscription_updated`, le statut et `renews_at` restent figés à la
  création (vu en décembre 2026 : « Renouvellement le 22 août »). Les
  événements de facture sont ignorés volontairement.

Tables par carnet (extrait, recettes) :

- **`meal_plan_entries`** — planning de repas de la semaine type : une ligne par
  créneau rempli, clé `(user_id, day_key, meal_key)`. Vider un créneau supprime
  sa ligne ; deux appareils peuvent modifier des repas différents sans
  s'écraser.
- **`cooking_history`** — compteur « déjà cuisiné » et date du dernier passage,
  clé `(user_id, recipe_id)`.

Côté sport :

- **`body_weight_entries`** — une pesée par jour au maximum.
- **`body_measurements`** — une série de mensurations par jour, cinq mesures
  facultatives en centimètres.

Côté budget — **Budget à deux** (migration `0022`) :

- **`budget_members`** — `(owner_id, member_id)` : `member_id` lit et écrit
  dans tout le carnet de budget de `owner_id`. Lecture et suppression par l'une
  ou l'autre partie (retirer / quitter), **aucune insertion directe** : on n'y
  entre que par une invitation acceptée. 4 membres au plus par carnet.
- **`budget_invites`** — lien à usage unique (`code` de 32 caractères
  hexadécimaux), valable 7 jours, 5 en attente au plus. Seul le propriétaire
  voit ses codes.
- **`can_access_budget(owner)`** (SECURITY DEFINER) — vrai pour le
  propriétaire ou un membre. Les politiques `*_all` des 8 tables du budget
  (`accounts`, `transactions`, `monthly_budgets`, `recurring_payments`,
  `saving_goals`, `sinking_funds`, `debts`, `investments`) s'appuient dessus :
  `user_id` reste **le propriétaire du carnet**, même pour une ligne saisie par
  un membre.
- RPC `create_budget_invite()`, `accept_budget_invite(code)`,
  `list_budget_shares()` (e-mails des seules personnes liées à l'appelant).
- L'abonnement reste **individuel** : chaque membre passe par son propre essai
  ou abonnement pour ouvrir l'app.

Suivi technique :

- **`client_errors`** — erreurs non rattrapées remontées par les quatre apps.
  Écriture ouverte (une erreur peut survenir avant la connexion), **lecture et
  purge réservées aux administrateurs** : les messages peuvent contenir des
  bribes de données personnelles.
- **`feedback`** (migration `0021`) — avis envoyés depuis la page « Avis » de
  chaque carnet : nature (`bug` / `idea` / `praise` / `other`), note 1–5
  facultative, message, chemin de la page, e-mail de contact facultatif,
  statut de traitement (`new` / `read` / `done`). Écriture ouverte (anonyme
  autorisé, jamais au nom d'autrui), chacun relit ses avis, **lecture complète
  et changement de statut réservés aux administrateurs** (panneau « Avis
  reçus » de la console). Migration `0023` : `public_consent` (accord de
  l'auteur à l'envoi), `public_name` (prénom ou pseudo, 1–40 caractères,
  facultatif) et `published` (choix de l'admin). Contrainte : jamais
  `published` sans `public_consent` ; à l'insertion, `published` doit être
  faux. La vitrine lit les avis publiés via la RPC publique
  **`get_public_reviews(max_count)`** (anon autorisé, SECURITY DEFINER) qui ne
  renvoie que carnet, note, message, prénom et date — jamais l'utilisateur,
  l'e-mail ni la page.

Fonctions RPC (SECURITY DEFINER, réservées aux admins via `is_admin()`) :
`grant_comp_access` / `revoke_comp_access` (premium gratuit, `source='comp'`),
`list_comp_access`, `admin_set_role`, `admin_delete_user`, `admin_overview`
et `admin_users` (migration `0008`), et **`admin_user_activity`** (migration
`0024`) : une ligne par compte avec inscription, dernière connexion,
abonnement (statut, source, `plan`, échéance) et, par carnet, date du dernier
ajout et nombre d'ajouts sur 7 jours — des dates et des compteurs, jamais de
contenu. Elle alimente le tableau de bord de la console (`src/lib/adminMetrics.ts`).

## SSO entre sous-domaines

`sharedAuthStorage` (présent dans chaque app) stocke la session Supabase dans
des **cookies posés sur `.lescarnets.app`** (fragmentés sous la limite ~4 Ko),
lisibles par tous les sous-domaines → **un login = connecté partout**.

⚠️ Garde-fou : ce mécanisme **ne s'active que sur `lescarnets.app`**. En local
ou sur `*.vercel.app`, repli automatique sur `localStorage` (comportement
Supabase par défaut). Aucun risque de casse hors production.

## Modèle d'accès & facturation

- **Essai gratuit 14 jours**, calculé depuis `user.created_at`.
- Verrou par app : constante `ENFORCE_TRIAL` dans `src/config/subscription.ts`
  (actuellement **`true`** partout → paywall actif). Quand `false`, accès ouvert
  à tous même après l'essai.
- L'accès est résolu par `EntitlementProvider` / `useEntitlement`, qui expose
  `{ status, isPremium, hasAccess, daysLeft }` à toute l'app (une seule lecture
  de l'abonnement partagé).

**Résolution de l'accès** (`isSubscriptionActive`) :

1. `status` = `active` ou `on_trial`, et le `plan` couvre ce carnet → accès.
2. `status` = `cancelled` avec `ends_at` futur → accès jusqu'à l'échéance.
3. Sinon, `created_at + 14 j` non dépassé → accès (essai).
4. Sinon → `expired` (écran de fin d'essai).

**Portée d'un `plan`** : un abonnement débloque un carnet si son `plan` vaut ce
carnet, `all`, ou `null` (offre unique « toute la suite »).

**Prix — source de vérité unique : `vitrine-carnet/src/config.ts` (`PRICING`).**
Suite complète 3,99 €/mois (39,99 €/an) ; un seul carnet 2,49 €/mois
(24,99 €/an). Les carnets **ne définissent aucun prix en local** : leur page
d'abonnement redirige vers le Hub (`lescarnets.app/#hub`), qui gère souscription
**et** résiliation (checkout Lemon Squeezy, `user_id` joint en donnée custom et
renvoyé par le webhook).

## Conventions & garde-fous communs

Règles apprises en corrigeant de vrais bugs — à respecter pour ne pas rouvrir
des plaies refermées :

- **Aucun dialogue natif.** Zéro `window.confirm` / `prompt` / `alert`. Utiliser
  le `DialogProvider` (sport, recettes) ou `ConfirmActionModal` (budget) —
  Promise-based, stylés, accessibles.
- **Stockage : upsert, jamais « tout supprimer puis réinsérer ».** Le motif
  nuke-and-repave a causé des pertes de données. Toujours upsert + nettoyage
  ciblé (`.not('id','in',(…))`).
- **Pas de colonne DB sans migration.** Un champ écrit dans Supabase doit
  exister en base (des colonnes fantômes ont déjà fait échouer toutes les
  insertions).
- **Grilles mobiles : colonnes définies (`grid-cols-1`…), jamais un `grid` nu.**
  Une grille sans colonnes déborde et force le dézoom sur mobile.
- **Brouillons de formulaires** en `localStorage` avec expiration 12 h (hook
  `useFormDraft`), mini-formulaires compris.
- **PWA installable** : capter `beforeinstallprompt` **au chargement du module**
  (`src/lib/installPrompt.ts`), pas dans un `useEffect` — sinon la bannière
  d'installation ne s'affiche jamais sur desktop. Gérer la safe-area
  (`viewport-fit=cover` + `env()`).

## État connu & points à surveiller

*Dernière révision : 4 septembre 2026.*

L'**audit technique** du 3 septembre 2026 est **intégralement traité**. Le
tableau de bord [issue #10](https://github.com/Lacharrogne/vitrine-carnet/issues/10)
en conserve le détail et l'historique.

### Acquis — ne pas rouvrir

- **Entitlement robuste** — `getSubscription()` distingue « lecture réussie »
  de « lecture en échec » et réessaie ; `decideEntitlement()` (pure, testée)
  **laisse entrer en cas d'échec** et se rabat sur le dernier statut connu.
  Une panne réseau ne peut plus verrouiller un abonné dehors.
- **Données synchronisées** — planning de repas, historique de cuisine
  (migration `0018`) et mensurations (`0019`) suivent le compte, avec reprise
  des données locales à la première connexion.
- **Intégration continue** — les quatre dépôts ont un workflow (build, lint,
  tests) et un job qui **refuse une PR touchant `src/` ou `supabase/` sans mise
  à jour du `CHANGELOG.md`**.
- **Lint bloquant, zéro erreur** — les rares exceptions sont annotées avec leur
  justification dans le code.
- **Tests** — 143 au total (recettes, budget, sport).
- **Suivi d'erreurs** — remontent dans `client_errors` (migration `0020`) :
  erreurs non rattrapées, promesses rejetées, plantages d'affichage
  (ErrorBoundary) et **tous les `console.error`** (sauvegardes ou synchros
  ratées), contexte compris. Anti-doublon et plafond de 10 envois par session
  (`src/lib/errorThrottle.ts`, `fromConsoleArgs`). Consultation dans la console
  d'administration, messages identiques regroupés.
- **Rappels du jour** — dans chaque carnet, une fois par jour à l'ouverture de
  l'accueil, Chloé rappelle ce qui arrive (charges sous 3 jours, séance du
  jour, menu) et la fin d'essai dans les 3 derniers jours. Rappel **dans
  l'app** (`src/lib/reminders.ts` + `DailyReminder.tsx`, identiques dans les 3
  carnets) : aucune notification serveur n'est en place.
- **Prix affichés** — le Hub et la console lisent tous `PRICING`
  (`src/config.ts`) via `PRICES` (`src/lib/subscription.ts`) : aucune valeur
  recopiée ailleurs.
- **Avis des utilisateurs** — page « Avis » (`/avis`) dans chaque carnet,
  stockés dans `feedback` (migration `0021`), triés dans la console. Avec
  l'accord de l'auteur (case à l'envoi, migration `0023`), l'admin peut en
  afficher sur la page d'accueil (section « Ils en parlent »,
  `src/components/Reviews.tsx`), qui se masque tant qu'aucun n'est publié.
  Les carnets renvoient l'avis sans les champs de publication si la base
  n'est pas encore migrée.
- **Ponts entre carnets** — par liens, jamais par écriture croisée dans les
  tables d'un autre carnet : recettes → budget (`/transactions?action=new&…`,
  dépense pré-remplie à valider) et sport → recettes
  (`/recipes?tri=proteines&source=sport`). Le budget ajuste lui-même les
  soldes : aucun autre carnet n'écrit dans `transactions`. Budget → sport : la page
  Abonnements lit `workouts` pour le coût par séance d'un abonnement sportif.
- **« Aujourd'hui »** — bloc du Hub (`#hub`) qui lit, sans jamais écrire, le
  menu du jour, la prochaine séance et les dépenses du mois (`src/lib/today.ts`).
- **« Ma semaine »** — bilan du Hub sous « Aujourd'hui » : dépenses, séances et
  recettes cuisinées depuis lundi, comparées à la même portion de la semaine
  dernière, avec un mot de Chloé. Lecture seule de `transactions`, `workouts`,
  `cooking_history` et `meal_plan_entries` ; calculs purs et testés dans
  `src/lib/weekly.ts`. L'épargne et les investissements ne comptent pas comme
  des dépenses.
- **Ton** — le Carnet de sport tutoie (ton de coach) ; la vitrine, les
  recettes et le budget vouvoient. Garder cette règle dans tout nouveau texte.

### À surveiller

- **Volume des erreurs** — la table n'a pas de purge automatique. Lancer
  `purge_client_errors(30)` de temps en temps, ou depuis le bouton de la
  console d'administration.
- **Gros fichiers** (découpés en décembre 2026, sans changement de
  comportement : formulaires, cartes et blocs dans `src/components/<domaine>/`) :
  restent au-dessus de 1 000 lignes `BudgetContext.tsx` 1760 l. (un seul
  fournisseur d'état ; ses calculs purs sont dans `src/lib/transactionEffects.ts`),
  `StatsPage.tsx` (budget) 1455 l., `RecipeDetailsPage.tsx` 1099 l. et
  `App.tsx` (sport) 1070 l. Aller plus loin demande de vrais hooks dédiés,
  pas un simple déplacement.

### Principes qui ne changent pas

- Toute évolution de prix se fait **uniquement** dans
  `vitrine-carnet/src/config.ts` — ne jamais réintroduire de config de prix
  dans les carnets.
- **On ne verrouille jamais sur un doute**, et **on n'écrase jamais des données
  sur la foi d'une lecture qui a échoué.**
