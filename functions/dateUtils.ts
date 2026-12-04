const timeFormat = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' })
const dateFormat = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'numeric', day: 'numeric' })

export function formatReviewTimestamp(timestampSeconds: number | null | undefined, { dateOnly = false } = {}): string {
  if (!timestampSeconds) return ''
  const date = new Date(timestampSeconds * 1000)
  const now = new Date()
  // Built via Date so DST can't shift "yesterday"
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  const time = timeFormat.format(date)

  if (date >= today) return `Today at ${time}`
  if (date >= yesterday) return `Yesterday at ${time}`
  return dateOnly ? dateFormat.format(date) : `${dateFormat.format(date)} ${time}`
}
