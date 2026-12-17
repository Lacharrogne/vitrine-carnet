import { supabase } from './supabase'
import type { UserActivity } from './adminMetrics'

export type AdminOverview = {
  users_total: number
  admins: number
  premium: number
  comp: number
  recipes: number
  accounts: number
  transactions: number
  workouts: number
  planned_workouts: number
}

export type AdminUser = {
  user_id: string
  email: string
  username: string | null
  role: string
  created_at: string
  sub_status: string
  sub_source: string
  recipes_count: number
  transactions_count: number
  workouts_count: number
}

function client() {
  if (!supabase) {
    throw new Error('Supabase n’est pas configuré sur cette page.')
  }
  return supabase
}

/** Rôle de l'utilisateur courant (`user` / `admin`). */
export async function getMyRole(userId: string): Promise<string> {
  const { data, error } = await client()
    .from('profiles')
    .select('role')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) throw error
  return (data?.role as string | undefined) ?? 'user'
}

/** Chiffres globaux (null si l'appelant n'est pas admin). */
export async function getOverview(): Promise<AdminOverview | null> {
  const { data, error } = await client().rpc('admin_overview')
  if (error) throw error
  return (data as AdminOverview | null) ?? null
}

/** Liste des utilisateurs avec activité par carnet. */
export async function listUsers(): Promise<AdminUser[]> {
  const { data, error } = await client().rpc('admin_users')
  if (error) throw error
  return (data as AdminUser[] | null) ?? []
}

export async function setRole(userId: string, role: 'user' | 'admin') {
  const { error } = await client().rpc('admin_set_role', {
    target_user_id: userId,
    new_role: role,
  })
  if (error) throw error
}

export async function grantComp(email: string) {
  const { error } = await client().rpc('grant_comp_access', {
    target_email: email,
  })
  if (error) throw error
}

export async function revokeComp(email: string) {
  const { error } = await client().rpc('revoke_comp_access', {
    target_email: email,
  })
  if (error) throw error
}

export async function deleteUser(userId: string) {
  const { error } = await client().rpc('admin_delete_user', {
    target_user_id: userId,
  })
  if (error) throw error
}

/* -------------------------------------------------------------------------- */
/*  Erreurs rencontrées par les utilisateurs (table `client_errors`)           */
/* -------------------------------------------------------------------------- */

export type ClientError = {
  id: string
  user_id: string | null
  app: string
  message: string
  stack: string | null
  path: string | null
  user_agent: string | null
  created_at: string
}

/**
 * Dernières erreurs remontées, les plus récentes d'abord.
 *
 * La RLS réserve déjà la lecture aux administrateurs : un non-admin reçoit
 * simplement une liste vide.
 */
export async function listClientErrors(limit = 200): Promise<ClientError[]> {
  const { data, error } = await client()
    .from('client_errors')
    .select('id, user_id, app, message, stack, path, user_agent, created_at')
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error
  return (data as ClientError[] | null) ?? []
}

/** Supprime les erreurs plus vieilles que `days` jours. Renvoie le nombre effacé. */
export async function purgeClientErrors(days: number): Promise<number> {
  const { data, error } = await client().rpc('purge_client_errors', { days })
  if (error) throw error
  return (data as number | null) ?? 0
}

/* -------------------------------------------------------------------------- */
/*  Avis des utilisateurs (table `feedback`, migration 0021)                  */
/* -------------------------------------------------------------------------- */

export type FeedbackStatus = 'new' | 'read' | 'done'

export type Feedback = {
  id: string
  user_id: string | null
  app: string
  kind: 'bug' | 'idea' | 'praise' | 'other'
  rating: number | null
  message: string
  path: string | null
  contact_email: string | null
  status: FeedbackStatus
  created_at: string
  /** Migration 0023 : l'auteur accepte l'affichage sur la vitrine. */
  public_consent: boolean
  public_name: string | null
  /** Choisi par l'admin pour la section « Ils en parlent » de la vitrine. */
  published: boolean
}

const FEEDBACK_COLUMNS = 'id, user_id, app, kind, rating, message, path, contact_email, status, created_at'

/**
 * Derniers avis reçus, les plus récents d'abord (lecture réservée par la RLS).
 * Si la migration 0023 n'est pas encore appliquée, on relit sans les colonnes
 * de publication plutôt que d'échouer.
 */
export async function listFeedback(limit = 200): Promise<Feedback[]> {
  const query = (columns: string) =>
    client().from('feedback').select(columns).order('created_at', { ascending: false }).limit(limit)

  let { data, error } = await query(`${FEEDBACK_COLUMNS}, public_consent, public_name, published`)
  if (error && (error.code === '42703' || error.code === 'PGRST204')) {
    ;({ data, error } = await query(FEEDBACK_COLUMNS))
  }
  if (error) throw error

  return ((data ?? []) as unknown as Partial<Feedback>[]).map((row) => ({
    ...(row as Feedback),
    public_consent: row.public_consent === true,
    public_name: row.public_name ?? null,
    published: row.published === true,
  }))
}

/** Publie (ou retire) un avis sur la vitrine ; refusé par la base sans l'accord de l'auteur. */
export async function setFeedbackPublished(id: string, published: boolean) {
  const { error } = await client().from('feedback').update({ published }).eq('id', id)
  if (error) throw error
}

export async function setFeedbackStatus(id: string, status: FeedbackStatus) {
  const { error } = await client().from('feedback').update({ status }).eq('id', id)
  if (error) throw error
}

/* -------------------------------------------------------------------------- */
/*  Tableau de bord (RPC `admin_user_activity`, migration 0024)               */
/* -------------------------------------------------------------------------- */

/**
 * Une ligne par compte pour le tableau de bord. Si la migration 0024 n'est
 * pas appliquée, on se replie sur `admin_users` : abonnements et essais
 * restent justes, seule l'activité (connexions, usage des carnets) manque.
 */
export async function listUserActivity(fallback: AdminUser[]): Promise<UserActivity[]> {
  const { data, error } = await client().rpc('admin_user_activity')
  if (!error) return (data as UserActivity[] | null) ?? []
  return fallback.map((user) => ({
    user_id: user.user_id,
    email: user.email,
    created_at: user.created_at,
    sub_status: user.sub_status,
    sub_source: user.sub_source,
  }))
}
