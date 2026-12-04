import { API_BASE_URL } from '@global/functions/constants'
import { MetricsObject } from '@global/functions/interface'

function readMetric(text: string, name: string): number | null {
  const match = text.match(new RegExp(`${name}\\s([\\d.e+]+)`))
  return match ? parseFloat(match[1]) : null
}

export async function GET(): Promise<Response> {
  try {
    const res = await fetch(`${API_BASE_URL}/metrics`, { cache: 'no-store' })
    if (!res.ok) throw new Error(`metrics responded ${res.status}`)
    const text = await res.text()
    const totalReviews = readMetric(text, 'review_count')
    const totalUsers = readMetric(text, 'user_count')
    if (totalReviews === null || totalUsers === null) throw new Error('metrics missing from response')

    const body: MetricsObject = { totalReviews, totalUsers }
    return Response.json(body)
  } catch (err) {
    console.error(err)
    return Response.json({ error: 'Metrics unavailable' }, { status: 502 })
  }
}

export const runtime = 'edge'
