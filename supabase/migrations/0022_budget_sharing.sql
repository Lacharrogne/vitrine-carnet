-- ============================================================================
--  « LES CARNETS » — Budget à deux : partager son Carnet de budget.
--  À exécuter dans le projet Supabase « Les Carnets ».
-- ----------------------------------------------------------------------------
--  Une personne (la « propriétaire » du budget) invite une autre personne par
--  un LIEN À USAGE UNIQUE (valable 7 jours). Une fois l'invitation acceptée,
--  l'invitée voit et modifie le budget de la propriétaire : comptes,
--  transactions, budgets, charges fixes, objectifs, dettes, placements.
--
--  Choix de sécurité :
--  - aucune recherche de compte par e-mail : seul le lien donne accès ;
--  - la règle d'accès des 8 tables du budget passe de « mes lignes » à
--    « mes lignes OU celles d'un budget dont je suis membre », via une seule
--    fonction `can_access_budget(owner)` ;
--  - chacune des deux personnes peut mettre fin au partage à tout moment ;
--  - 4 membres au plus par budget (couple, famille).
--
--  Rejouable : `if not exists`, `create or replace`, `drop policy if exists`.
-- ============================================================================

-- --------------------------------------------------------------------------
--  Membres d'un budget partagé
-- --------------------------------------------------------------------------
create table if not exists public.budget_members (
  owner_id uuid not null references auth.users (id) on delete cascade,
  member_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (owner_id, member_id),
  constraint budget_members_not_self check (owner_id <> member_id)
);

create index if not exists budget_members_member_idx
  on public.budget_members (member_id);

alter table public.budget_members enable row level security;

-- Chacune des deux personnes voit le lien qui les unit…
drop policy if exists budget_members_select on public.budget_members;
create policy budget_members_select on public.budget_members
  for select using (auth.uid() = owner_id or auth.uid() = member_id);

-- … et peut y mettre fin (retirer un membre, ou quitter un budget).
drop policy if exists budget_members_delete on public.budget_members;
create policy budget_members_delete on public.budget_members
  for delete using (auth.uid() = owner_id or auth.uid() = member_id);

-- Pas de politique d'insertion : on ne devient membre QUE par
-- `accept_budget_invite`, avec un lien valide.

-- --------------------------------------------------------------------------
--  Invitations (liens à usage unique)
-- --------------------------------------------------------------------------
create table if not exists public.budget_invites (
  code text primary key,
  owner_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  used_by uuid references auth.users (id) on delete set null,
  used_at timestamptz
);

create index if not exists budget_invites_owner_idx
  on public.budget_invites (owner_id);

alter table public.budget_invites enable row level security;

-- La propriétaire voit et annule ses invitations. Personne d'autre ne peut
-- lister les codes (sinon on pourrait en deviner un).
drop policy if exists budget_invites_select_own on public.budget_invites;
create policy budget_invites_select_own on public.budget_invites
  for select using (auth.uid() = owner_id);

drop policy if exists budget_invites_delete_own on public.budget_invites;
create policy budget_invites_delete_own on public.budget_invites
  for delete using (auth.uid() = owner_id);

-- --------------------------------------------------------------------------
--  Règle d'accès unique
-- --------------------------------------------------------------------------
create or replace function public.can_access_budget(owner uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null and (
    auth.uid() = owner
    or exists (
      select 1 from public.budget_members m
      where m.owner_id = owner and m.member_id = auth.uid()
    )
  );
$$;

-- Les 8 tables du Carnet de budget : même règle, lecture comme écriture.
drop policy if exists accounts_all on public.accounts;
create policy accounts_all on public.accounts for all
  using (public.can_access_budget(user_id)) with check (public.can_access_budget(user_id));

drop policy if exists debts_all on public.debts;
create policy debts_all on public.debts for all
  using (public.can_access_budget(user_id)) with check (public.can_access_budget(user_id));

drop policy if exists saving_goals_all on public.saving_goals;
create policy saving_goals_all on public.saving_goals for all
  using (public.can_access_budget(user_id)) with check (public.can_access_budget(user_id));

drop policy if exists sinking_funds_all on public.sinking_funds;
create policy sinking_funds_all on public.sinking_funds for all
  using (public.can_access_budget(user_id)) with check (public.can_access_budget(user_id));

drop policy if exists investments_all on public.investments;
create policy investments_all on public.investments for all
  using (public.can_access_budget(user_id)) with check (public.can_access_budget(user_id));

drop policy if exists transactions_all on public.transactions;
create policy transactions_all on public.transactions for all
  using (public.can_access_budget(user_id)) with check (public.can_access_budget(user_id));

drop policy if exists recurring_payments_all on public.recurring_payments;
create policy recurring_payments_all on public.recurring_payments for all
  using (public.can_access_budget(user_id)) with check (public.can_access_budget(user_id));

drop policy if exists monthly_budgets_all on public.monthly_budgets;
create policy monthly_budgets_all on public.monthly_budgets for all
  using (public.can_access_budget(user_id)) with check (public.can_access_budget(user_id));

-- --------------------------------------------------------------------------
--  Fonctions appelées par l'application
-- --------------------------------------------------------------------------

-- Crée un lien d'invitation (32 caractères aléatoires, 7 jours).
create or replace function public.create_budget_invite()
returns text
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  new_code text;
begin
  if auth.uid() is null then
    raise exception 'Connexion requise.' using errcode = '42501';
  end if;

  -- Ménage : invitations expirées ou déjà utilisées de cette personne.
  delete from public.budget_invites
  where owner_id = auth.uid() and (expires_at < now() or used_by is not null);

  if (select count(*) from public.budget_invites where owner_id = auth.uid()) >= 5 then
    raise exception 'Trop d''invitations en attente.' using errcode = 'P0001';
  end if;

  new_code := replace(gen_random_uuid()::text, '-', '');
  insert into public.budget_invites (code, owner_id) values (new_code, auth.uid());
  return new_code;
end;
$$;

-- Accepte une invitation. Renvoie l'identifiant du budget rejoint.
create or replace function public.accept_budget_invite(invite_code text)
returns uuid
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  invite public.budget_invites%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Connexion requise.' using errcode = '42501';
  end if;

  select * into invite from public.budget_invites
  where code = invite_code
  for update;

  if not found or invite.used_by is not null or invite.expires_at < now() then
    raise exception 'Invitation invalide ou expirée.' using errcode = 'P0001';
  end if;

  if invite.owner_id = auth.uid() then
    raise exception 'C''est votre propre invitation.' using errcode = 'P0001';
  end if;

  if not exists (
    select 1 from public.budget_members
    where owner_id = invite.owner_id and member_id = auth.uid()
  ) and (
    select count(*) from public.budget_members where owner_id = invite.owner_id
  ) >= 4 then
    raise exception 'Ce budget est déjà partagé avec 4 personnes.' using errcode = 'P0001';
  end if;

  insert into public.budget_members (owner_id, member_id)
  values (invite.owner_id, auth.uid())
  on conflict do nothing;

  update public.budget_invites
  set used_by = auth.uid(), used_at = now()
  where code = invite_code;

  return invite.owner_id;
end;
$$;

-- Personnes liées à moi par un partage, avec leur e-mail (pour savoir qui est
-- qui). Ne renvoie QUE les partages dont je fais partie.
create or replace function public.list_budget_shares()
returns table (
  owner_id uuid,
  member_id uuid,
  owner_email text,
  member_email text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select m.owner_id, m.member_id, o.email::text, u.email::text, m.created_at
  from public.budget_members m
  join auth.users o on o.id = m.owner_id
  join auth.users u on u.id = m.member_id
  where auth.uid() is not null
    and (m.owner_id = auth.uid() or m.member_id = auth.uid())
  order by m.created_at;
$$;

revoke all on function public.create_budget_invite() from public, anon;
revoke all on function public.accept_budget_invite(text) from public, anon;
revoke all on function public.list_budget_shares() from public, anon;
grant execute on function public.create_budget_invite() to authenticated;
grant execute on function public.accept_budget_invite(text) to authenticated;
grant execute on function public.list_budget_shares() to authenticated;
grant execute on function public.can_access_budget(uuid) to authenticated;
