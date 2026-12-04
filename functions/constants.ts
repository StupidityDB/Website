export const API_BASE_URL = 'https://manti.vendicated.dev'
export const SITE_URL = 'https://reviewdb.mantikafasi.dev'

export const DISCORD_LOGIN_URL =
  'https://discord.com/api/oauth2/authorize?client_id=915703782174752809&redirect_uri=https%3A%2F%2Fmanti.vendicated.dev%2Fapi%2Freviewdb%2Fauthweb&response_type=code&scope=identify'

export const DEFAULT_AVATAR = '/defaultAvatar.png'

export const SESSION_DAYS = 3
export const SESSION_MAX_AGE_SECONDS = SESSION_DAYS * 24 * 60 * 60

export const UserType = {
  Banned: -1,
  User: 0,
  Admin: 1,
  Moderator: 2,
} as const
export type UserType = (typeof UserType)[keyof typeof UserType]

export const ReviewType = {
  User: 0,
  Server: 1,
  Support: 2,
  System: 3,
} as const
export type ReviewType = (typeof ReviewType)[keyof typeof ReviewType]
