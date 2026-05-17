import { UnifiedListing } from '../_shared/types.ts'

const CLIENT_ID = Deno.env.get('EBAY_CLIENT_ID') ?? ''
const CLIENT_SECRET = Deno.env.get('EBAY_CLIENT_SECRET') ?? ''

let cachedToken: { token: string; expiresAt: number } | null = null

async function getToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAt) return cachedToken.token
  const credentials = btoa(`${CLIENT_ID}:${CLIENT_SECRET}`)
  const res = await fetch('https://api.ebay.com/identity/v1/oauth2/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials&scope=https://api.ebay.com/oauth/api_scope',
  })
  const data = await res.json()
  cachedToken = { token: data.access_token, expiresAt: Date.now() + (data.expires_in - 60) * 1000 }
  return cachedToken.token
}

// Category IDs for eBay France
const EBAY_CATEGORY: Record<string, string> = {
  vinyl:          '306',
  'video-games':  '139973',
  manga:          '261186',
  'trading-cards':'2536',
  toys:           '238',
  'board-games':  '180967',
}

export async function searchEbay(
  q: string,
  category: string,
  filters: Record<string, string>,
  page = 1,
  pageSize = 20
): Promise<{ results: UnifiedListing[]; total: number }> {
  if (!CLIENT_ID || !CLIENT_SECRET) return { results: [], total: 0 }
  try {
    const token = await getToken()
    // Append artist/year to the query for text-based filtering
    const parts = [q, filters.artist, filters.year].filter(Boolean)
    const fullQ = parts.join(' ')
    const offset = (page - 1) * pageSize
    const params = new URLSearchParams({ q: fullQ, limit: String(pageSize), offset: String(offset) })

    const catId = EBAY_CATEGORY[category]
    if (catId) params.set('category_ids', catId)

    const filterParts: string[] = []
    if (filters.condition === 'new')    filterParts.push('conditions:{NEW}')
    if (filters.condition === 'used')   filterParts.push('conditions:{USED}')
    if (filters.condition === 'sealed') filterParts.push('conditions:{NEW}')
    if (filterParts.length) params.set('filter', filterParts.join(','))

    const res = await fetch(`https://api.ebay.com/buy/browse/v1/item_summary/search?${params}`, {
      headers: { Authorization: `Bearer ${token}`, 'X-EBAY-C-MARKETPLACE-ID': 'EBAY_FR' },
    })
    const data = await res.json()
    const total = parseInt(String(data.total ?? '0'), 10)

    return {
      total,
      results: (data.itemSummaries ?? []).map((item: Record<string, unknown>): UnifiedListing => {
        const price = item.price as { value: string; currency: string } | undefined
        const seller = item.seller as { username: string; feedbackPercentage?: string } | undefined
        const location = item.itemLocation as { city?: string } | undefined
        const thumbs = item.thumbnailImages as { imageUrl: string }[] | undefined
        const img = item.image as { imageUrl: string } | undefined
        return {
          id: `ebay:${item.itemId}`,
          platform: 'ebay',
          externalId: String(item.itemId),
          title: String(item.title ?? ''),
          price: price ? parseFloat(price.value) : undefined,
          currency: price?.currency ?? 'EUR',
          imageUrl: thumbs?.[0]?.imageUrl ?? img?.imageUrl,
          condition: String(item.condition ?? ''),
          url: String(item.itemWebUrl ?? ''),
          seller: seller ? { name: seller.username, rating: parseFloat(seller.feedbackPercentage ?? '0') } : undefined,
          location: location?.city,
          listedAt: String(item.itemCreationDate ?? ''),
        }
      }),
    }
  } catch {
    return { results: [], total: 0 }
  }
}
