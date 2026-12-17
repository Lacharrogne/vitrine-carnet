-- ============================================================================
--  « LES CARNETS » — Avis publiables sur la vitrine, avec consentement.
--  À exécuter dans le projet Supabase « Les Carnets », après 0021.
-- ----------------------------------------------------------------------------
--  Un avis n'est affiché publiquement que si DEUX conditions sont réunies :
--    1. son auteur l'a accepté au moment de l'envoi (`public_consent`) ;
--    2. l'administrateur l'a choisi (`published`).
--  La vitrine ne lit jamais la table : elle appelle `get_public_reviews`, qui
--  n'expose que le carnet, la note, le message, le prénom choisi et la date —
--  jamais l'utilisateur, l'e-mail ni la page d'origine.
-- ============================================================================

alter table public.feedback
  add column if not exists public_consent boolean not null default false;

-- Prénom (ou pseudo) affiché sous l'avis ; facultatif.
alter table public.feedback
  add column if not exists public_name text;

alter table public.feedback
  add column if not exists published boolean not null default false;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'feedback_public_name_sane') then
    alter table public.feedback
      add constraint feedback_public_name_sane
      check (public_name is null or length(btrim(public_name)) between 1 and 40);
  end if;

  -- Jamais de publication sans l'accord de l'auteur.
  if not exists (select 1 from pg_constraint where conname = 'feedback_published_needs_consent') then
    alter table public.feedback
      add constraint feedback_published_needs_consent
      check (not published or public_consent);
  end if;
end $$;

-- Un utilisateur ne peut pas publier lui-même son avis : à l'envoi,
-- `published` reste faux. Seul l'admin le passe à vrai (politique d'update).
drop policy if exists feedback_insert on public.feedback;
create policy feedback_insert on public.feedback
  for insert to anon, authenticated
  with check ((user_id is null or user_id = auth.uid()) and published = false);

create index if not exists feedback_published_idx
  on public.feedback (created_at desc) where published;

create or replace function public.get_public_reviews(max_count integer default 6)
returns table (app text, rating smallint, message text, public_name text, created_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select f.app, f.rating, f.message, f.public_name, f.created_at
  from public.feedback f
  where f.published and f.public_consent
  order by f.created_at desc
  limit least(greatest(coalesce(max_count, 6), 1), 12);
$$;

revoke all on function public.get_public_reviews(integer) from public;
grant execute on function public.get_public_reviews(integer) to anon, authenticated;
