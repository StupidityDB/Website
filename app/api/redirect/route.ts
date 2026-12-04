import { getRdbUser } from '@global/functions/RDBAPI'
import { SESSION_MAX_AGE_SECONDS } from '@global/functions/constants'

function errorResponse(details: string, status: number): Response {
  return new Response(JSON.stringify({ error: 'Failed to log in', details }), { status })
}

// Reject targets that resolve off-site, e.g. "//evil.com"
function safeRedirectUrl(page: string, requestUrl: URL): string {
  const target = new URL(`/${page}`, requestUrl)
  return target.origin === requestUrl.origin ? target.href : new URL('/dashboard', requestUrl).href
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url)
  // searchParams.get already decodes the token
  const token = url.searchParams.get('token') || ''
  const page = url.searchParams.get('page') || 'dashboard'
  const support = `Please try again, or join our Discord server for support: ${url.host}/discord`

  if (!token) return errorResponse(`You did not provide a token. ${support}`, 400)

  try {
    const res = await getRdbUser({ token })
    if (!res?.discordID) return errorResponse(`You potentially provided an invalid token. ${support}`, 401)

    const response = new Response(null, {
      status: 307,
      headers: { Location: safeRedirectUrl(page, url) },
    })
    const attributes = `Path=/; Max-Age=${SESSION_MAX_AGE_SECONDS}; Secure; SameSite=Strict`
    response.headers.append('Set-Cookie', `rdbToken=${encodeURIComponent(token)}; ${attributes}`)
    response.headers.append('Set-Cookie', `rdbUserInfo=${encodeURIComponent(JSON.stringify(res))}; ${attributes}`)
    return response
  } catch (err: unknown) {
    console.error(err)
    return errorResponse(err instanceof Error ? err.message : `An unexpected error occurred. ${support}`, 500)
  }
}

export const runtime = 'edge'
