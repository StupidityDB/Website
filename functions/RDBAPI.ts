// Shared by client, edge and server code, so no browser-only imports

import { API_BASE_URL } from '@global/functions/constants'
import {
  AddReview,
  ApiResult,
  DeleteReview,
  GetReviews,
  GetUser,
  LeaderboardUser,
  ReportReview,
  Review,
  Settings,
  UserProfile,
} from '@global/functions/interface'

interface RawResponse<T> {
  ok: boolean
  status: number
  data: T | null
}

// Never throws. Network and JSON errors return { ok: false, data: null }.
async function request<T>(path: string, init?: RequestInit): Promise<RawResponse<T>> {
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, init)
    const data = (await res.json().catch(() => null)) as T | null
    return { ok: res.ok, status: res.status, data }
  } catch (err) {
    console.error(`ReviewDB API request failed: ${path}`, err)
    return { ok: false, status: 0, data: null }
  }
}

async function requestData<T>(path: string, init?: RequestInit): Promise<T | null> {
  const { ok, data } = await request<T>(path, init)
  return ok ? data : null
}

// Always returns { success, message }, keeping the server's message on failure
async function requestResult<T extends ApiResult>(path: string, init?: RequestInit): Promise<Partial<T> & ApiResult> {
  const { ok, data } = await request<Partial<T>>(path, init)
  const result: ApiResult = {
    success: ok && data?.success !== false,
    message: typeof data?.message === 'string' ? data.message : '',
  }
  return { ...data, ...result } as Partial<T> & ApiResult
}

async function requestOk(path: string, init?: RequestInit): Promise<boolean> {
  return (await request(path, init)).ok
}

/* users */

export async function getRdbUser({ token }: { token: string }): Promise<GetUser | null> {
  const user = await requestData<GetUser>('/api/reviewdb/users', {
    method: 'POST',
    body: JSON.stringify({ token }),
  })
  return user?.discordID ? user : null
}

export function getUserInfoByID({ discordID }: { discordID: string }): Promise<UserProfile | null> {
  return requestData<UserProfile>(`/api/reviewdb/users/${encodeURIComponent(discordID)}`)
}

/* reviews */

export async function getReviews({ discordID }: { discordID: string }): Promise<GetReviews> {
  const res = await requestResult<GetReviews>(`/api/reviewdb/users/${encodeURIComponent(discordID)}/reviews`)
  return { ...res, reviews: Array.isArray(res.reviews) ? res.reviews : [] }
}

export async function searchReviews({ token, query }: { token: string; query: string }): Promise<GetReviews> {
  const res = await requestResult<GetReviews>('/api/reviewdb/reviews', {
    method: 'POST',
    body: JSON.stringify({ token, query }),
  })
  return { ...res, reviews: Array.isArray(res.reviews) ? res.reviews : [] }
}

export async function addReview({
  discordID,
  review,
}: {
  discordID: string
  review: { token: string; comment: string; reviewtype: number }
}): Promise<AddReview> {
  const res = await requestResult<AddReview>(`/api/reviewdb/users/${encodeURIComponent(discordID)}/reviews`, {
    method: 'PUT',
    body: JSON.stringify(review),
  })
  return { ...res, updated: res.updated ?? false }
}

export function deleteReview({
  reviewID,
  discordID,
  token,
}: {
  reviewID: number
  discordID: string
  token: string
}): Promise<DeleteReview> {
  return requestResult<DeleteReview>(`/api/reviewdb/users/${encodeURIComponent(discordID)}/reviews`, {
    method: 'DELETE',
    body: JSON.stringify({ reviewid: reviewID, token }),
  })
}

export function reportReview({ reviewID, token }: { reviewID: number; token: string }): Promise<ReportReview> {
  return requestResult<ReportReview>('/api/reviewdb/reports', {
    method: 'PUT',
    body: JSON.stringify({ reviewid: reviewID, token }),
  })
}

export function voteReview({
  reviewID,
  token,
  isUpvote,
}: {
  reviewID: number
  token: string
  isUpvote: boolean
}): Promise<ApiResult> {
  return requestResult(`/api/reviewdb/reviews/${reviewID}/vote`, {
    method: 'POST',
    headers: { Authorization: token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ isUpvote }),
  })
}

export function getReviewVotes({
  discordID,
  token,
}: {
  discordID: string
  token: string
}): Promise<{ success: boolean; votes: { reviewID: number; isUpvote: boolean }[] } | null> {
  return requestData(`/api/reviewdb/users/${encodeURIComponent(discordID)}/reviews/votes`, {
    headers: { Authorization: token },
  })
}

// Throw so an outage fails the build instead of prerendering an empty list
export async function getLeaderboard(): Promise<LeaderboardUser[]> {
  const leaderboard = await requestData<LeaderboardUser[]>('/api/reviewdb/leaderboard', { next: { revalidate: 300 } })
  if (!Array.isArray(leaderboard)) throw new Error('Failed to fetch the ReviewDB leaderboard')
  return leaderboard
}

/* account */

export function getRDBSettings({ token }: { token: string }): Promise<Settings | null> {
  return requestData<Settings>('/api/reviewdb/settings', {
    headers: { Authorization: token },
  })
}

export function setRDBSettings({
  settings,
  token,
}: {
  settings: Pick<Settings, 'opt'>
  token: string
}): Promise<boolean> {
  return requestOk('/api/reviewdb/settings', {
    method: 'PATCH',
    headers: { Authorization: token },
    body: JSON.stringify(settings),
  })
}

export function submitRDBAppeal({ token, appealText }: { token: string; appealText: string }): Promise<ApiResult> {
  return requestResult('/api/reviewdb/appeals', {
    method: 'PUT',
    headers: { Authorization: token },
    body: JSON.stringify({ appealText }),
  })
}

export function oauthGithub({ code, token }: { code: string; token: string }): Promise<ApiResult> {
  return requestResult(`/api/reviewdb/oauth/github?code=${encodeURIComponent(code)}`, {
    method: 'POST',
    headers: { Authorization: token },
  })
}

/* admin */

export interface AdminUser {
  id: number
  discord_id: string
  username: string
  profile_photo: string
  type: number
  warning_count: number
  opted_out: boolean
  reputation: number
}

export interface AdminReport {
  id: number
  reviewID: number
  timestamp: string
  review: Review
  reporter: AdminUser
}

export interface AdminBadge {
  id: number
  targetDiscordID: string
  name: string
  icon: string
  redirectURL: string
  type: number
  description: string
}

export interface AdminFilters {
  profaneWords: string[]
  lightProfaneWords: string[]
  banWords: string[]
}

const adminHeaders = (token: string): HeadersInit => ({
  Authorization: token,
  'Content-Type': 'application/json',
})

export function getAdminUser({ id, token }: { id: string; token: string }): Promise<AdminUser | null> {
  return requestData(`/api/reviewdb/admin/users/${encodeURIComponent(id)}`, { headers: adminHeaders(token) })
}

export function getAdminUserReviews({
  id,
  token,
}: {
  id: string
  token: string
}): Promise<{ reviews: Review[]; reviewCount: number } | null> {
  return requestData(`/api/reviewdb/admin/users/${encodeURIComponent(id)}/reviews`, { headers: adminHeaders(token) })
}

export function updateAdminUser({
  user,
  token,
}: {
  user: Pick<AdminUser, 'id' | 'type'>
  token: string
}): Promise<boolean> {
  return requestOk('/api/reviewdb/admin/users', {
    method: 'PATCH',
    headers: adminHeaders(token),
    body: JSON.stringify(user),
  })
}

export async function getAdminReports({
  token,
  limit = 20,
  offset = 0,
}: {
  token: string
  limit?: number
  offset?: number
}): Promise<AdminReport[] | null> {
  const reports = await requestData<AdminReport[]>(`/api/reviewdb/admin/reports?limit=${limit}&offset=${offset}`, {
    headers: adminHeaders(token),
  })
  return Array.isArray(reports) ? reports : null
}

export function dismissAdminReports({ reportIDs, token }: { reportIDs: number[]; token: string }): Promise<boolean> {
  return requestOk('/api/reviewdb/admin/reports', {
    method: 'DELETE',
    headers: adminHeaders(token),
    body: JSON.stringify({ reportIDs }),
  })
}

export function banAdminUser({
  id,
  reviewID,
  days,
  token,
}: {
  id: string
  reviewID?: number
  days: 1 | 3 | 7 | 30
  token: string
}): Promise<ApiResult> {
  return requestResult(`/api/reviewdb/admin/users/${encodeURIComponent(id)}/ban`, {
    method: 'POST',
    headers: adminHeaders(token),
    body: JSON.stringify({ days, reviewID }),
  })
}

export async function getAdminBadges({ token }: { token: string }): Promise<AdminBadge[]> {
  const badges = await requestData<AdminBadge[]>('/api/reviewdb/admin/badges', { headers: adminHeaders(token) })
  return Array.isArray(badges) ? badges : []
}

export function addAdminBadge({ badge, token }: { badge: Omit<AdminBadge, 'id'>; token: string }): Promise<boolean> {
  return requestOk('/api/reviewdb/admin/badges', {
    method: 'PUT',
    headers: adminHeaders(token),
    body: JSON.stringify(badge),
  })
}

export function deleteAdminBadge({ id, token }: { id: number; token: string }): Promise<boolean> {
  return requestOk(`/api/reviewdb/admin/badges?id=${id}`, { method: 'DELETE', headers: adminHeaders(token) })
}

export function getAdminFilters({ token }: { token: string }): Promise<AdminFilters | null> {
  return requestData('/api/reviewdb/admin/filters', { headers: adminHeaders(token) })
}

export function updateAdminFilter({
  word,
  type,
  remove,
  token,
}: {
  word: string
  type: 'profane' | 'lightProfane' | 'ban'
  remove?: boolean
  token: string
}): Promise<boolean> {
  return requestOk('/api/reviewdb/admin/filters', {
    method: remove ? 'DELETE' : 'PUT',
    headers: adminHeaders(token),
    body: JSON.stringify({ word, type }),
  })
}
