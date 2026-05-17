import { UnifiedListing } from '../_shared/types.ts'

// Vinted catalog IDs (FR) per category
const VINTED_CATALOG: Record<string, string> = {
  vinyl:          '281',
  'retro-games':  '1356',
  'video-games':  '1356',
  manga:          '1353',
  anime:          '131',
  toys:           '131',
  lego:           '950',
  sneakers:       '305',
  'board-games':  '1357',
  'trading-cards': '131',
}

const HEADERS_BASE = {
  'User-Agent': 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
  'Accept-Language': 'fr-FR,fr;q=0.9',
}

// Vinted's public API requires a valid session cookie — fetch one from the homepage first
async function getSessionCookie(): Promise<string> {
  const res = await fetch('https://www.vinted.fr/catalog', {
    redirect: 'follow',
    headers: { ...HEADERS_BASE, Accept: 'text/html,application/xhtml+xml' },
  })
  const raw = res.headers.get('set-cookie') ?? ''
  const match = raw.match(/_vinted_fr_session=([^;,\s]+)/)
  return match ? `_vinted_fr_session=${match[1]}` : ''
}

export async function searchVinted(
  q: string,
  category: string,
  filters: Record<string, string>
): Promise<UnifiedListing[]> {
  try {
    const sessionCookie = await getSessionCookie()
    if (!sessionCookie) return []

    const params = new URLSearchParams({
      search_text: q,
      per_page: '20',
      order: 'newest_first',
      currency: 'EUR',
    })

    const catalogId = VINTED_CATALOG[category]
    if (catalogId) params.set('catalog_ids', catalogId)

    if (filters.condition === 'new') params.set('status_ids', '6')
    else if (filters.condition === 'used') params.set('status_ids', '3')

    const res = await fetch(`https://www.vinted.fr/api/v2/catalog/items?${params}`, {
      headers: {
        ...HEADERS_BASE,
        Accept: 'application/json',
        Cookie: sessionCookie,
      },
    })

    if (!res.ok) return []
    const data = await res.json()

    interface VintedPhoto { url: string }
    interface VintedUser { login: string; feedback_reputation?: number; city?: string }
    interface VintedItem {
      id: number
      title: string
      price?: string
      currency?: string
      photos?: VintedPhoto[]
      photo?: VintedPhoto
      url?: string
      status?: string
      user?: VintedUser
      city?: string
      created_at_ts?: number
    }

    return (data.items ?? []).map((item: VintedItem): UnifiedListing => ({
      id: `vinted:${item.id}`,
      platform: 'vinted',
      externalId: String(item.id),
      title: item.title,
      price: item.price ? parseFloat(item.price) : undefined,
      currency: item.currency ?? 'EUR',
      imageUrl: item.photos?.[0]?.url ?? item.photo?.url,
      condition: item.status,
      url: item.url ?? `https://www.vinted.fr/items/${item.id}`,
      seller: item.user
        ? { name: item.user.login, rating: item.user.feedback_reputation, location: item.user.city }
        : undefined,
      location: item.city,
      listedAt: item.created_at_ts ? new Date(item.created_at_ts * 1000).toISOString() : undefined,
    }))
  } catch {
    return []
  }
}
