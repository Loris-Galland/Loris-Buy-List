import { UnifiedListing } from '../_shared/types.ts'

const TOKEN = Deno.env.get('DISCOGS_TOKEN') ?? ''

const FORMAT_MAP: Record<string, string> = {
  'LP': 'Vinyl',
  'CD': 'CD',
  '7"': "7\"",
  'Cassette': 'Cassette',
  'Box Set': 'Box Set',
}

const HEADERS = {
  Authorization: `Discogs token=${TOKEN}`,
  'User-Agent': 'LorisBuyList/1.0 +https://github.com/loris/buyslist',
}

interface MarketStats {
  lowest_price: { currency: string; value: number } | null
  num_for_sale: number
}

export async function searchDiscogs(
  q: string,
  filters: Record<string, string>,
  page = 1,
  pageSize = 20
): Promise<{ results: UnifiedListing[]; total: number }> {
  if (!TOKEN) return { results: [], total: 0 }
  try {
    // curr_abbr forces Discogs to return lowest_price in EUR instead of leaving it null
    const params = new URLSearchParams({
      q, type: 'release',
      per_page: String(pageSize),
      page: String(page),
      curr_abbr: 'EUR',
    })
    if (filters.format && FORMAT_MAP[filters.format]) params.set('format', FORMAT_MAP[filters.format])
    if (filters.genre) params.set('genre', filters.genre)
    // User-specified year takes priority over decade chip
    if (filters.year) params.set('year', filters.year)
    else if (filters.decade) params.set('year', filters.decade)
    if (filters.artist) params.set('artist', filters.artist)

    const res = await fetch(`https://api.discogs.com/database/search?${params}`, { headers: HEADERS })
    if (!res.ok) return { results: [], total: 0 }
    const data = await res.json()
    const total = parseInt(String(data.pagination?.items ?? '0'), 10)

    const items: Record<string, unknown>[] = data.results ?? []

    const results: UnifiedListing[] = items.map((item): UnifiedListing => {
      // format is an array of strings in the search API (not array of objects)
      const formats = item.format as string[] | undefined
      const genres = item.genre as string[] | undefined
      const labels = item.label as string[] | undefined
      const cover = String(item.cover_image ?? '')
      const hasImage = cover && !cover.includes('spacer') && !cover.includes('no_image')

      const rawPrice = item.lowest_price as number | string | null | undefined
      const parsedPrice = rawPrice != null ? parseFloat(String(rawPrice)) : undefined

      return {
        id: `discogs:${item.id}`,
        platform: 'discogs',
        externalId: String(item.id),
        title: String(item.title ?? ''),
        price: parsedPrice !== undefined && !isNaN(parsedPrice) && parsedPrice > 0 ? parsedPrice : undefined,
        currency: 'EUR',
        imageUrl: hasImage ? cover : undefined,
        url: `https://www.discogs.com/sell/release/${item.id}`,
        meta: {
          format: formats?.[0],
          genre: genres,
          year: item.year,
          label: labels?.[0],
          country: item.country,
          numForSale: item.num_for_sale,
        },
      }
    })

    // For items that have listings but no price from the search response,
    // fetch marketplace stats in parallel (up to 8 to avoid rate limits)
    const needsPrice = results.filter(
      r => r.price === undefined && (r.meta?.numForSale as number) > 0
    )
    if (needsPrice.length > 0) {
      const batch = needsPrice.slice(0, 8)
      const statsResults = await Promise.all(
        batch.map(r =>
          fetch(`https://api.discogs.com/marketplace/stats/${r.externalId}?curr_abbr=EUR`, { headers: HEADERS })
            .then(s => s.ok ? s.json() as Promise<MarketStats> : null)
            .catch(() => null)
        )
      )
      for (let i = 0; i < batch.length; i++) {
        const stat = statsResults[i]
        if (stat?.lowest_price?.value) {
          const idx = results.findIndex(r => r.externalId === batch[i].externalId)
          if (idx >= 0) {
            results[idx] = {
              ...results[idx],
              price: stat.lowest_price.value,
              currency: stat.lowest_price.currency ?? 'EUR',
            }
          }
        }
      }
    }

    return { results, total }
  } catch {
    return { results: [], total: 0 }
  }
}
