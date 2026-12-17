-- ============================================================================
--  « LES CARNETS » — Tableau de bord de la console : activité par utilisateur.
--  À exécuter dans le projet Supabase « Les Carnets », après 0012.
-- ----------------------------------------------------------------------------
--  `admin_user_activity()` renvoie, pour chaque compte, de quoi calculer les
--  indicateurs du tableau de bord (essais, conversion, revenu, utilisateurs
--  actifs, usage de chaque carnet) :
--    - date d'inscription et dernière connexion ;
--    - abonnement : statut, source, formule (`plan`), échéance ;
--    - par carnet : date du dernier ajout et nombre d'ajouts sur 7 jours.
--  Uniquement des dates et des compteurs : aucun contenu (recette, montant,
--  séance) n'est exposé. Réservée aux administrateurs via `is_admin()`.
-- ============================================================================

create or replace function public.admin_user_activity()
returns table (
  user_id uuid,
  email text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  sub_status text,
  sub_source text,
  plan text,
  ends_at timestamptz,
  recipes_last_at timestamptz,
  recipes_7d bigint,
  transactions_last_at timestamptz,
  transactions_7d bigint,
  workouts_last_at timestamptz,
  workouts_7d bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select
    u.id,
    u.email::text,
    u.created_at,
    u.last_sign_in_at,
    coalesce(s.status, 'none'),
    coalesce(s.source, '—'),
    s.plan,
    s.ends_at,
    r.last_at, coalesce(r.week, 0),
    t.last_at, coalesce(t.week, 0),
    w.last_at, coalesce(w.week, 0)
  from auth.users u
  left join public.subscriptions s on s.user_id = u.id
  left join lateral (
    select max(x.created_at) as last_at,
           count(*) filter (where x.created_at >= now() - interval '7 days') as week
    from public.recipes x where x.user_id = u.id
  ) r on true
  left join lateral (
    select max(x.created_at) as last_at,
           count(*) filter (where x.created_at >= now() - interval '7 days') as week
    from public.transactions x where x.user_id = u.id
  ) t on true
  left join lateral (
    select max(x.created_at) as last_at,
           count(*) filter (where x.created_at >= now() - interval '7 days') as week
    from public.workouts x where x.user_id = u.id
  ) w on true
  where public.is_admin()
  order by u.created_at desc;
$$;

revoke all on function public.admin_user_activity() from public;
grant execute on function public.admin_user_activity() to authenticated;
