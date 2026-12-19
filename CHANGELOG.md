# Journal des changements — Vitrine & Hub « Les Carnets » 📔

Main courante du dépôt central : **ce qui a été fait, quand, et pourquoi**.
Ordre antéchronologique (le plus récent en haut).

> Chaque modification est consignée ici **dans le même commit** que le
> changement. Voir `CLAUDE.md` pour le format et la règle.
>
> ⚠️ Ce dépôt porte les **migrations SQL centrales** des quatre apps : une
> entrée décrivant une migration doit être particulièrement précise.
>
> Ce journal démarre le 2026-07-26 ; l'historique antérieur est dans `git log`.

---

## 2026-12-19

### Captures d'écran des trois carnets refaites (#42)

- **Ce qui change** : les images de la section d'aperçu (`public/shot-{budget,recettes,sport}` en 1440, 960 et 480 px) montrent les textes actuels des carnets.
- **Pourquoi** : les anciennes captures affichaient des phrases réécrites depuis (« Une vue calme et complète », « Suivi sportif & motivation »…).
- **À savoir** : méthode, sans jamais capturer un vrai compte. Budget : mode démo (`sessionStorage` `budget-demo-mode`=`1`, `localStorage` `cb-tour-done`=`1`). Sport : démo hors connexion, en fermant « Tes premiers pas » et le rappel du jour. Recettes n'a pas de démo : Supabase est simulé dans Playwright (faux compte « Camille », abonnement actif, six recettes d'exemple), bandeau d'essai fermé. Partout : Chloé et le bandeau « Mode démo » masqués, fenêtre 1280×960 à l'échelle 1,5, puis WebP qualité 82.

### Textes réécrits pour ne plus faire « généré par IA » (#41)

- **Ce qui change** : les textes sont plus concrets et décrivent ce que fait l'appli. Les tirets longs « — » sont remplacés par une ponctuation normale, et les formules creuses (« en toute sérénité », « sans prise de tête », « en un clic », « la puissance d'un tableur… », « le même soin ») sont retirées. Les halos flous décoratifs restés dans le code sont supprimés. Zones touchées : Toute la page d'accueil (accroche, problèmes, carnets, points communs, avantages, aperçu, étapes, mot de l'équipe, appel final), tarifs, Hub, descriptions des carnets dans `config.ts`, FAQ et balises de partage. Les icônes `Sparkles` sont retirées.
- **Pourquoi** : demande explicite. Aucun carnet ne doit donner l'impression d'avoir été écrit par une IA, ce qui serait un signal d'alerte pour les visiteurs.
- **À savoir** : la règle « Textes sans effet IA » est ajoutée dans `CLAUDE.md`. Le « — » reste admis seul pour une case vide dans un tableau.

### Chloé n'a plus la tête coupée quand elle saute (#40)

- **Ce qui change** : en bas de page, Chloé n'est plus coupée qu'en bas, derrière le bloc. Quand on la touche et qu'elle saute, sa tête reste entière.
- **Pourquoi** : retour sur téléphone : pendant l'animation, le haut de sa tête était tronqué, dans les 4 carnets.
- **À savoir** : le cadre `.chloe-peek-frame` utilise `clip-path: inset(-200% -100% 0 -100%)` au lieu de `overflow: hidden`. Le correctif est identique dans les 4 dépôts.

### Doc : événements requis du webhook Lemon Squeezy (#39)

- **Ce qui change** : `ARCHITECTURE.md` liste les événements auxquels le webhook doit être abonné côté Lemon Squeezy (`subscription_created`, `_updated`, `_cancelled`, `_resumed`, `_expired`).
- **Pourquoi** : la date de renouvellement de l'abonnement était restée figée au 22 août faute d'événement `subscription_updated` ; le réglage a été corrigé chez Lemon Squeezy le 2026-12-19.
- **À savoir** : les lignes déjà en base ne se corrigent qu'au prochain événement de chaque abonnement (prochain paiement, résiliation…). En attendant, le Hub masque une date passée.

## 2026-12-18

### Hub : plus de date de renouvellement périmée ; console plus claire (#38)

- **Ce qui change** :
  - Hub : une date de renouvellement déjà passée n'est plus affichée (« Renouvellement le 22 août 2026 » s'affichait en décembre).
  - Console : « Actifs 7 j » devient « Connectés 7 j », et « Usage des carnets » devient « Contenu ajouté (7 j) », avec une phrase qui explique la différence (une visite ne compte pas).
- **Pourquoi** : audit avec un compte réel.
- **À savoir** : la date de renouvellement n'est mise à jour que si Lemon Squeezy envoie l'événement `subscription_updated` au webhook `ls-webhook`. À vérifier dans les réglages du webhook chez Lemon Squeezy (cocher `subscription_updated`, et aussi `subscription_cancelled`, `subscription_expired`, `subscription_resumed`) : sinon le statut et les dates restent figés à la création de l'abonnement.

### Audit : Échap et fond des fenêtres (#37)

- **Ce qui change** : la touche Échap ferme la fenêtre de connexion et la confirmation de suppression de la console d'administration ; le fond de ces fenêtres n'est plus flouté.
- **Pourquoi** : audit complet des carnets ; le flou allait contre l'identité « Pop autocollant » (pas de flou).
- **À savoir** : nouveau hook `useEscapeKey` (`src/lib/useEscapeKey.ts`).

## 2026-12-17

### Console : un vrai tableau de bord pour piloter les abonnements (#36)

- **Ce qui change** : le haut de la console d’administration devient un tableau de bord : revenu mensuel estimé (suite et carnet seul comptés à leur prix), clients payants, essais en cours, taux de conversion essai → abonnement, utilisateurs actifs sur 7 et 30 jours, comptes partis, essais non convertis, inscriptions des 8 dernières semaines, usage de chaque carnet sur 7 jours, et deux listes d’e-mails à relancer (essais qui finissent d’ici 3 jours, essais finis cette semaine sans abonnement). Nouvelle RPC `admin_user_activity` (migration `0024`).
- **Pourquoi** : piloter le SaaS avec des chiffres. L’ancien bandeau comptait les essais Lemon Squeezy (`on_trial`) comme des clients « Premium » et dans le revenu, et appliquait le prix de la suite à tout le monde : le revenu était surestimé. Le filtre « Premium » de la liste et son badge ne retiennent plus que les abonnements actifs.
- **À savoir** : **la migration `0024` est à exécuter dans Supabase**. Sans elle, le tableau de bord se replie sur `admin_users` : abonnements, essais, conversion et revenu restent justes, mais « Actifs 7 j » et « Usage des carnets » affichent « — ». Le revenu suppose une formule mensuelle (l’annuel n’est pas distingué en base). La conversion se calcule sur les comptes dont l’essai est terminé, hors accès offerts. L’usage du budget compte les transactions rattachées au carnet de leur titulaire (Budget à deux). Calculs purs et testés dans `src/lib/adminMetrics.ts`.

### Vitrine plus convaincante : vrais avis, FAQ juste, meilleur référencement (#35)

- **Ce qui change** : nouvelle section « Ils en parlent » sur la page d’accueil, alimentée par de vrais avis envoyés depuis la page « Avis » des carnets — uniquement ceux dont l’auteur a coché « J’accepte que mon avis soit affiché », puis choisis dans la console (bouton « Afficher sur la vitrine » dans « Avis reçus »). Migration `0023` (colonnes `public_consent`, `public_name`, `published` et RPC publique `get_public_reviews`). La FAQ est réécrite : elle affirmait à tort qu’il faut un compte par carnet (un seul suffit), affiche désormais les vrais prix lus dans `PRICING`, et répond à deux nouvelles questions (les carnets se parlent-ils, comment donner son avis). Référencement : titre et description plus parlants, adresse canonique, aperçus de partage complets (image en adresse absolue), `sitemap.xml`, et données structurées (organisation, site, les trois applications avec leur prix, FAQ) générées au build.
- **Pourquoi** : rendre la vitrine plus convaincante (étape 4 du plan) : de vrais témoignages, des réponses exactes et une meilleure présence dans les moteurs de recherche.
- **À savoir** : **la migration `0023` est à exécuter dans Supabase** ; avant, la section d’avis reste cachée et la console affiche les avis comme avant. Jamais de faux avis pour remplir : la section ne s’affiche que s’il y a au moins un avis publié. La FAQ vit dans `src/data/faq.ts` (texte brut) : la modifier met à jour la page **et** le JSON-LD. Les captures d’écran datent de la nouvelle identité (#26, #33), elles restent à jour.

### « Ma semaine » : un bilan hebdomadaire des trois carnets dans le Hub (#34)

- **Ce qui change** : sous « Aujourd'hui », le Hub affiche le bilan de la semaine en cours : dépenses (et la catégorie principale), séances et temps actif, recettes cuisinées et repas planifiés, chacun comparé à la même portion de la semaine dernière (lundi → même jour). Chloé résume la semaine en une phrase encourageante. Seuls les carnets accessibles s'affichent.
- **Pourquoi** : donner une raison de revenir chaque semaine et rendre visible l'intérêt d'avoir les trois carnets ensemble.
- **À savoir** : lecture seule, aucune nouvelle table ni migration. L'épargne et les investissements ne comptent pas comme des dépenses. Pour les recettes, seule la dernière date de cuisson est connue : on compte les recettes cuisinées depuis lundi, sans comparaison avec la semaine passée. La vitrine a désormais des tests (vitest, `npm run test`, lancés par la CI) ; `vitest` a été ajouté avec `--legacy-peer-deps` à cause d'un bug de npm sur une dépendance optionnelle.

### Plus rapide et plus lisible : audit vitesse et accessibilité (#33)

- **Ce qui change** : les polices Fredoka et Nunito sont hébergées par l'app (`public/fonts`, licence OFL jointe) au lieu d'être chargées chez Google ; le logo affiché est une petite version WebP (`logo-192.webp`, 10 Ko au lieu de 52 Ko) ; un `robots.txt` est ajouté ; le service worker garde polices et logo pour le hors-ligne (version de cache incrémentée). Captures de la page d'accueil servies en 480, 960 ou 1440 px selon l'écran (`srcSet`), logos des carnets en WebP 192 px, tomate et vert profonds légèrement assombris comme dans les carnets, logo de la barre de navigation sans texte alternatif redondant. Résultat mesuré : vitesse 83 → 95, SEO 92 → 100.
- **Pourquoi** : audit Lighthouse et axe des pages. La feuille de polices Google bloquait l'affichage (jusqu'à 0,9 s) et envoyait l'adresse IP des visiteurs à Google, un point sensible au regard du RGPD. Le contrôle d'accessibilité relevait des textes sous le contraste minimal (4,5:1) et des champs sans nom lisible par un lecteur d'écran.
- **À savoir** : ne pas remettre de lien vers fonts.googleapis.com. Une nouvelle graisse se déclare dans le bloc `@font-face` en fin de `src/index.css` (les fichiers couvrent déjà 400 à 900). Pour un texte gris secondaire, utiliser `slate-500`/`stone-500` minimum : `-400` est réservé aux icônes et bordures.

### Carte des gros fichiers mise à jour après le découpage (#32)

- **Ce qui change** : la ligne « Fichiers devenus très gros » d'`ARCHITECTURE.md` décrit l'état après le découpage des carnets (budget #51, sport #54, recettes #51) et liste les quatre fichiers qui dépassent encore 1 000 lignes.
- **Pourquoi** : l'ancienne liste annonçait des tailles qui n'étaient plus vraies.
- **À savoir** : les fichiers restants sont d'un seul tenant (un fournisseur d'état, une page de statistiques, une fiche recette, le routeur du sport) : les alléger demandera des hooks dédiés, pas un simple déplacement.

### Hub : offres plus lisibles, fin d'essai annoncée, prix enfin à une seule source

- **Ce qui change** :
  - L'interrupteur Mensuel / Annuel est placé **au-dessus** de l'offre complète, qu'il modifie aussi (il était en dessous).
  - En annuel, l'équivalent mensuel s'affiche (« soit 3,33 € / mois »).
  - Dans les 3 derniers jours d'essai, un encadré « Plus que 2 jours d'essai » rappelle que les données restent à l'utilisateur et fait défiler jusqu'aux offres.
  - Les halos flous de la carte « Meilleure offre » sont retirés (règle de l'identité).
  - La réassurance ajoute « vos données restent à vous ».
- **Pourquoi** : rendre le choix de formule plus simple au moment où l'essai se termine.
- **À savoir** :
  - `PRICES` (`src/lib/subscription.ts`) recopiait les prix en dur : il lit désormais `PRICING` (`src/config.ts`). Il en va de même pour la durée d'essai du Hub, le calcul « deux carnets à l'unité », et l'estimation de revenu de la console d'administration, qui comptait encore 5,99 € par abonné au lieu de 3,99 €.
  - Ne pas mettre de lien `#ancre` dans le Hub : la vitrine route sur le hash (`#hub`).

### Vérification mobile : menu corrigé

- **Ce qui change** : la bande en haut du menu mobile ne mord plus sur le premier lien à l'ouverture.
- **Pourquoi** : revue des 4 apps en taille téléphone (360 et 390 px) ; aucune page ne déborde en largeur.
- **À savoir** : les mentions légales et la politique de confidentialité contiennent encore des champs à compléter (raison sociale, SIRET, adresse, directeur de publication, région d'hébergement).

### Les erreurs de sauvegarde remontent enfin au suivi d'erreurs

- **Ce qui change** : en production, chaque `console.error` (sauvegarde ratée, synchro en échec, lecture refusée…) est désormais envoyé dans `client_errors`, avec son contexte (« Erreur lors de la sauvegarde — Failed to fetch »). Les erreurs Supabase (objets `{ message, code }`) sont lues correctement. Une même erreur vue deux fois (ErrorBoundary puis console) ne part qu'une fois.
- **Pourquoi** : le suivi d'erreurs ne voyait que les plantages. Les échecs rattrapés dans des `catch`, ceux qu'un utilisateur subit sans rien dire, restaient invisibles.
- **À savoir** : la console du navigateur garde son comportement. Le plafond de 10 envois par session et l'anti-doublon d'une minute s'appliquent toujours ; la logique de lecture est pure et testée (`fromConsoleArgs` dans `src/lib/errorThrottle.ts`, identique dans les 4 dépôts).

## 2026-12-16

### Boîte à outils : Chloé fête les réussites

- **Ce qui change** : `src/lib/playful.ts` gagne `celebrate()`, `crossedThreshold()` et `reachedMilestone()`, et un composant `CelebrationHost` (Chloé qui surgit en bas de l'écran avec une bulle) est monté dans l'app, comme dans les trois carnets.
- **Pourquoi** : garder la boîte à outils ludique identique dans les 4 dépôts ; les carnets s'en servent pour fêter objectifs, séries et paliers.
- **À savoir** : la vitrine ne déclenche aucune fête pour l'instant.

### Animations ludiques : Chloé vivante et explosions d'emoji

- **Ce qui change** : Chloé sautille au survol sur l'accueil, dans « Mon
  espace » et sur les écrans de connexion. Elle surgit au-dessus du pied de
  page en faisant défiler. Toucher un carnet de l'étagère de l'accueil fait
  jaillir ses symboles (fruits, pièces, éclairs). L'interrupteur se trouve en
  bas de « Mon espace ».
- **Pourquoi** : rendre les carnets plus vivants et mignons, dans l'esprit du
  curseur « gant de cuisine » : de petites surprises qui récompensent les
  gestes du quotidien.
- **À savoir** : réglage « Animations ludiques » (activé par défaut, clé locale
  `lescarnets-playful`). « Réduire les animations » du système coupe tout.
  Aucun son. Les explosions se déclarent avec `data-burst="🍓,🧁"` (option
  `data-burst-count`) ou `burstAtCenter([...])` après un enregistrement réussi.
  Le code de `src/lib/playful.ts` et de `src/components/playful/` est
  identique dans les 4 dépôts.

### Chasse aux derniers restes de l'ancienne identité

- **Ce qui change** : la barre de navigation n'est plus translucide ni floutée.
  C'est désormais un aplat crème (blanc une fois la page défilée), bordé d'encre.
  Même traitement pour l'en-tête de la console d'administration et
  l'invitation à installer l'app. Les écrans « Mon espace » et « Console
  d'administration » (non connecté) montrent Chloé à la place de l'emoji 🔐. Les
  boutons d'action foncés (se connecter, s'abonner, installer, actions de la
  console) passent en Bonbon avec un texte encre. Les champs (connexion, console)
  sont blancs, avec un contour encre de 2 px et un relief au focus, sans halo.
  Les ocres codés en dur deviennent le nouveau jeton `honey-deep`. Le bouton du
  Carnet de budget passe en Pomme. L'encadré « Un esprit, plusieurs carnets »
  reçoit un contour d'autocollant. Les captures de la vitrine
  (`shot-*.webp`) sont refaites après les retouches des trois carnets.
- **Pourquoi** : après la refonte, ces détails gardaient l'ancien style
  (flou, boutons encre, emoji à la place de la mascotte, bruns d'avant).
- **À savoir** : `--color-honey-deep` (#8a5a00) sert de texte Soleil sur fond
  clair. Ne jamais mettre de `text-honey` sur fond clair.

### Nouvelle identité « Pop autocollant » et nouvelle Chloé

- **Ce qui change** : la vitrine et le Hub changent de look, comme les trois
  carnets : fond crème à petits points, texte et contours encre (#22183A),
  couleur propre Bonbon (#FF8AC8), titres Fredoka et texte Nunito, cartes et
  boutons façon autocollant, plus de dégradés (le mot mis en avant du titre
  est surligné en jaune Soleil). Chloé est redessinée (version vectorielle) :
  nouveaux logos des quatre apps et icônes d'app. Elle présente l'étagère des
  carnets sur la page d'accueil et accueille dans le Hub. Les captures des
  apps (section « Aperçu ») montrent leur nouveau look.
- **Pourquoi** : une identité commune, reconnaissable au premier coup d'œil,
  avec une couleur vive par carnet ; Chloé devient le visage de la famille.
- **À savoir** : les jetons historiques (`terracotta`, `sage`, `azure`,
  `honey`, `espresso`, `bark`…) sont conservés mais remappés vers la nouvelle
  palette ; nouveaux jetons `bonbon` et `lilas`. Pour du texte coloré sur fond
  clair, utiliser les variantes `-deep`. `ARCHITECTURE.md` décrit désormais
  l'identité commune.

### Grand ménage du code

- **Ce qui change** : suppression de `PLAN-SUITE.md` (plan de juillet devenu
  faux : ancien domaine, ancien prix, isolation par schéma abandonnée), de la
  constante `ECOSYSTEM` et de la fonction `ownedCarnets`, jamais utilisées.
  Ajout d'une « Carte du code » dans `CLAUDE.md`.
- **Pourquoi** : un document de plan obsolète induit en erreur ; l'état réel
  est décrit dans `ARCHITECTURE.md`.
- **À savoir** : aucun changement visible pour l'utilisateur.

### Budget à deux : partage d'un carnet de budget (migration 0022)

- **Ce qui change** : nouvelle migration `0022_budget_sharing.sql` — tables
  `budget_members` et `budget_invites`, fonction `can_access_budget()`, et les
  politiques des 8 tables du budget acceptent désormais le propriétaire **ou**
  un membre invité. Trois RPC : créer une invitation, l'accepter, lister ses
  partages.
- **Pourquoi** : tenir un budget de couple ou de colocation est la première
  raison de choisir une app de budget plutôt qu'une autre ; les leaders le
  proposent, il nous manquait.
- **À savoir** : à exécuter **à la main** dans l'éditeur SQL de Supabase
  (après la 0021). Sans elle, le carnet de budget fonctionne comme avant et
  affiche « Le partage arrive très bientôt ». La migration est rejouable sans
  erreur. On n'entre dans `budget_members` que par `accept_budget_invite` : ne
  jamais ajouter de politique d'insertion directe. `user_id` désigne toujours
  le propriétaire du carnet.

## 2026-12-15

### « Aujourd'hui » : les trois carnets d'un coup d'œil dans le Hub

- **Ce qui change** : en haut de « Mon espace » (`#hub`), un bloc « Aujourd'hui » montre le menu du jour (planning des recettes, liens vers chaque recette), la prochaine séance prévue et le nombre de séances de la semaine, et les dépenses du mois (dont celles du jour), chacun avec un raccourci vers son carnet. Seuls les carnets accessibles (essai ou abonnement) apparaissent.
- **Pourquoi** : étape 2 du plan « Les Carnets 2027 » — que la suite se vive comme un seul carnet et non trois applis séparées.
- **À savoir** : **lecture seule** des tables `meal_plan_entries`, `planned_workouts`, `workouts` et `transactions` (RLS : chacun ne lit que ses lignes). Chaque bloc se charge séparément ; s'il échoue, il invite à ouvrir le carnet plutôt que d'afficher un chiffre faux (`src/lib/today.ts`). Le planning des repas est une semaine type (jours, pas dates) : le menu affiché est celui du jour de la semaine.

## 2026-12-15

### Avis des utilisateurs : migration 0021 et panneau « Avis reçus »

- **Ce qui change** : la migration `0021_feedback.sql` (écrite et testée en septembre, restée sur une branche) rejoint `main`. La console d'administration gagne un panneau « Avis reçus » : filtre « à traiter / nouveaux / lus / traités », note moyenne, e-mail de contact quand la personne en a laissé un, et boutons pour classer chaque avis.
- **Pourquoi** : décision prise — une page « Avis » dans chaque carnet. Le suivi d'erreurs dit ce qui plante ; seuls les avis disent ce qui manque ou déçoit.
- **À savoir** : **la migration 0021 doit être exécutée à la main** dans l'éditeur SQL de Supabase. Tant qu'elle ne l'est pas, le panneau affiche « Impossible de charger les avis » et les pages Avis des carnets ne peuvent rien envoyer. `ARCHITECTURE.md` documente aussi désormais les ponts entre carnets et la règle du ton (le sport tutoie, les autres vouvoient).


## 2026-12-14

### La vitrine montre le vrai produit, plus tôt

- **Ce qui change** : les trois aperçus de la section « Un aperçu » sont refaits à partir des démos — budget avec un mois complet et un score de santé, sport avec séances, objectif entamé et prochaine séance, recettes avec les mieux notées. La section remonte juste sous l'en-tête. Images en WebP : 3,3 Mo → 250 Ko.
- **Pourquoi** : l'ancien aperçu du budget montrait un tableau de bord à moitié vide (« Configuration à 50 % », dépenses à 0,00 €), avec des soldes qui ressemblaient à ceux d'un vrai compte. Et la section n'arrivait qu'après deux sections d'explications.
- **À savoir** : pour refaire ces aperçus, ouvrir les démos (budget : « Explorer un carnet d'exemple » ; sport : sans connexion), masquer le bandeau « Mode démo », capturer en 1280 px de large ×1,5, convertir en WebP à 1 440 px. Ne jamais capturer un vrai compte.

## 2026-09-04

### Les erreurs se consultent depuis la console d'administration

- **Ce qui change** : nouveau panneau « Erreurs rencontrées » dans la console
  d'admin — filtrage par carnet, rafraîchissement, pile d'appel dépliable et
  bouton de purge au-delà de 30 jours. Les messages **identiques sont
  regroupés**, avec le nombre d'occurrences et, surtout, le nombre de
  **personnes** touchées.
- **Pourquoi** : sans écran, les erreurs remontées auraient dormi dans une
  table que personne n'ouvre — on n'aurait fait que déplacer le problème.
- **À savoir** : ce qui compte n'est pas la cinquantième occurrence d'un même
  plantage mais le fait qu'il touche plusieurs comptes, d'où la pastille
  « N personnes ». La lecture reste réservée aux administrateurs par la RLS.
  `ARCHITECTURE.md` est mis à jour : l'audit du 3 septembre est intégralement
  traité.

### Les erreurs rencontrées ne disparaissent plus dans le vide

- **Ce qui change** : les erreurs non rattrapées (plantage de rendu, promesse
  rejetée, erreur globale) sont remontées vers la table `client_errors` du
  socle. L'`ErrorBoundary`, qui écrivait jusqu'ici dans une console que
  personne ne lit, les signale désormais vraiment. La remontée reste inactive si Supabase n'est pas configuré.
- **Pourquoi** : un incident chez un utilisateur n'était connu que s'il prenait
  la peine d'écrire — ou jamais.
- **À savoir** : actif **en production uniquement**. Trois garde-fous : la
  remontée n'échoue jamais bruyamment (un problème de journalisation ne doit
  pas devenir un problème d'application), les doublons et le débit sont
  plafonnés (un composant qui plante en boucle n'enverra qu'**une** erreur),
  et seul le **chemin** de la page est transmis — jamais les paramètres d'URL,
  qui peuvent contenir des jetons. Nécessite la migration `0020`.

### Migration 0020 — suivi des erreurs rencontrées par les utilisateurs

- **Ce qui change** : nouvelle table `client_errors`, destinée à recevoir les
  erreurs non rattrapées des quatre applications, plus une fonction de purge
  réservée aux administrateurs. Rien côté application pour l'instant.
- **Pourquoi** : une erreur survenue chez quelqu'un n'allait nulle part — elle
  s'affichait dans une console que personne ne regarde. Un incident n'était
  connu que si la personne prenait la peine d'écrire, ou jamais.
- **À savoir** : l'écriture est **ouverte aux visiteurs non connectés** (une
  erreur peut survenir avant la connexion), mais la **lecture est réservée aux
  administrateurs** : un message d'erreur peut contenir des bribes de données
  personnelles. Des contraintes de taille bornent les messages pour qu'une
  boucle d'erreurs ne puisse pas gonfler la base. Vérifiée sur PostgreSQL 16 :
  un utilisateur ordinaire ne lit rien (pas même ses propres erreurs), ne
  supprime rien, et ne peut pas attribuer une erreur à quelqu'un d'autre.

### Migration 0019 — mensurations corporelles

- **Ce qui change** : nouvelle table privée `body_measurements` (RLS
  propriétaire seul), une ligne par date avec cinq mesures facultatives en
  centimètres. Rien côté application pour l'instant : la migration prépare le
  terrain.
- **Pourquoi** : sur la page « Corps » du carnet de sport, le poids était déjà
  rattaché au compte mais les mensurations vivaient uniquement dans le
  navigateur. Dans une même interface, la moitié des données suivait
  l'utilisateur et l'autre non — changer de téléphone effaçait l'historique de
  mensurations, silencieusement.
- **À savoir** : deux garde-fous que la table du poids n'a pas — une ligne
  entièrement vide est refusée (pas d'entrées fantômes dans l'historique), et
  une mesure nulle ou négative aussi (erreur de saisie, pas une donnée).
  Migration vérifiée sur une base PostgreSQL 16 jetable : rejouable,
  contraintes et cascade conformes.

### ARCHITECTURE.md : état connu remis à jour

- **Ce qui change** : la section « État connu » distingue désormais ce qui a
  été **corrigé** (entitlement, synchronisation du planning, CI, bundle sport)
  de ce qui reste **ouvert** (mensurations sport, tests, lint, absence de suivi
  d'erreurs).
- **Pourquoi** : elle décrivait encore comme problèmes actuels quatre points
  réglés dans la journée. Un document périmé est pire que pas de document : il
  fait repartir une session future sur de fausses pistes.
- **À savoir** : cette section se relit à chaque correction d'un point d'audit.

### Migration 0018 — planning de repas & historique de cuisine

- **Ce qui change** : deux nouvelles tables privées (RLS propriétaire seul),
  `meal_plan_entries` (une ligne par créneau **rempli** de la semaine type) et
  `cooking_history` (compteur « déjà cuisiné » + date). Rien côté application
  pour l'instant : la migration prépare le terrain.
- **Pourquoi** : ces données ne vivaient que dans le navigateur, alors que le
  planning est une fonctionnalité **payante** — rempli sur le téléphone, il
  n'apparaissait pas sur l'ordinateur, et vider le cache l'effaçait sans
  recours.
- **À savoir** : une ligne par créneau (et non un document unique) pour que
  deux appareils modifiant des repas différents ne s'écrasent pas, et pour ne
  jamais avoir à réécrire tout le planning. Vider un créneau = supprimer sa
  ligne. Les deux tables partent en cascade avec le compte ou la recette
  concernée. Migration vérifiée sur une base PostgreSQL 16 jetable :
  rejouable, contraintes et cascades conformes.

### Intégration continue (CI)

- **Ce qui change** : ajout d'un workflow GitHub Actions qui, sur chaque PR et
  sur `main`, installe les dépendances, passe le lint, (pas de lint ni de tests dans ce dépôt) et vérifie que le
  build compile. Un second job **refuse toute PR qui touche à `src/` ou
  `supabase/` sans mettre à jour `CHANGELOG.md`**.
- **Pourquoi** : aucun dépôt n'avait de CI — rien n'empêchait de fusionner une
  PR qui casse le build, et la main courante ne tenait que par la discipline.
- **À savoir** : le lint est **non bloquant** pour l'instant (`continue-on-error`),
  car il remonte des erreurs préexistantes. Le rendre bloquant une fois
  celles-ci corrigées, en retirant cette ligne du workflow.

### Mise en place de la main courante

- **Ce qui change** : ajout de ce `CHANGELOG.md` et d'un `CLAUDE.md` qui fixe
  les règles de travail du dépôt (dont l'obligation de tenir ce journal).
- **Pourquoi** : garder une trace précise des décisions, afin qu'une session
  future — sans le contexte de celle qui a fait le changement — sache ce qui a
  déjà été fait et pourquoi.

### Constats de l'audit consignés dans ARCHITECTURE.md (#11)

- **Ce qui change** : la section « Points à surveiller » devient un **état
  connu** renvoyant au tableau de bord d'audit (#10).
- **À savoir** : les deux chemins sensibles à connaître avant de toucher au
  code sont l'**entitlement fragile** (une erreur de lecture d'abonnement peut
  bloquer un abonné payant) et les **données premium non synchronisées**
  (planning, historique, mensurations en `localStorage`).

### Audit technique de l'écosystème (#10)

- **Ce qui change** : ouverture d'un tableau de bord recensant 9 constats
  répartis en tickets sur les quatre dépôts.
- **Pourquoi** : ces constats ne vivaient que dans une conversation ; ils
  auraient été perdus.

## 2026-09-03

### README corrigé et ARCHITECTURE.md ajouté (#9)

- **Ce qui change** : le README n'affirme plus que la vitrine est « 100 %
  statique, sans Supabase » ; ajout d'`ARCHITECTURE.md`, référence de
  l'écosystème (socle partagé, SSO, modèle d'accès, garde-fous).
- **Pourquoi** : c'était devenu **faux** — la vitrine porte désormais
  l'authentification, le Hub d'abonnement et la console d'administration.

### L'invite d'installation ne s'affichait pas sur PC (#8)

- **Ce qui change** : `beforeinstallprompt` est capté dès le chargement du
  module (`src/lib/installPrompt.ts`), et non plus dans un `useEffect`.

## 2026-09-01

### Fenêtre in-app pour la confirmation admin (#7)

- **Ce qui change** : le `window.confirm` de la console d'administration devient
  une fenêtre in-app.

## 2026-08-30 → 08-31

### Mobile : grilles et menu (#5, #6)

- **Ce qui change** : `grid-cols-1` sur les grilles mono-colonne ; fondu en haut
  du menu ouvert.

## 2026-08-29

### Encoche et barre d'accueil iOS (#4)

## 2026-08-28

### La vitrine devient installable (#3)

- **Ce qui change** : manifest, service worker, icônes et bannière
  d'installation pour « Les Carnets ».

## 2026-08-27

### Mobile : le menu ouvert remplit l'écran (#2)

## 2026-08-21 → 08-22

### Webhook Lemon Squeezy : ne traiter que les abonnements (#1)

- **Ce qui change** : `ls-webhook` ignore désormais les événements
  facture/commande.
- **Pourquoi** : ces événements écrasaient le statut par `paid` et
  **verrouillaient des abonnés actifs** hors de leur app.
- **À savoir** : incident de facturation à ne pas reproduire — seul l'objet
  `subscriptions` fait foi.

### Edge Function `import-recipe`

- **Ce qui change** : récupère une page de recette côté serveur et lit le
  schema.org Recipe (JSON-LD) pour préremplir le formulaire.
- **Pourquoi** : contourner le CORS, impossible à faire depuis le navigateur.

## 2026-08-20

### Migrations : brouillons, notes, collections, photos d'avis

- **Ce qui change** : colonne `status` sur `recipes` (brouillons) ; tables
  `recipe_notes`, `recipe_collections` et `recipe_collection_items` ; colonne
  `image_url` sur `recipe_reviews` ; table `user_preferences` (préférences
  synchronisées au compte).

## 2026-07-26

### Pages légales et acceptation des CGU

- **Ce qui change** : pages CGU, confidentialité et mentions légales, liens dans
  le pied de page, et case d'acceptation obligatoire à l'inscription.
