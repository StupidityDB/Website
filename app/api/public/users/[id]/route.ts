import { getPublicData } from '@global/functions/publicDataProxy'

export const runtime = 'edge'
export const dynamic = 'force-dynamic'

export function GET(request: Request, { params }: { params: { id: string } }): Promise<Response> {
  return getPublicData(request, params.id)
}
