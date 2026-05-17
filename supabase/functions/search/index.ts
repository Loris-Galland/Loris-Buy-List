import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'
import { UnifiedListing, SearchResponse } from '../_shared/types.ts'
import { searchEbay } from './ebay.ts'
import { searchDiscogs } from './discogs.ts'
import { searchIGDB } from './igdb.ts'
import { searchVinted } from './vinted.ts'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
)

// Which platforms to query per category
const CATEGORY_PLATFORMS: Record<string, string[]> = {
  vinyl:          ['discogs', 'ebay', 'vinted'],
  'video-games':  ['ebay', 'igdb', 'vinted'],
  'trading-cards':['ebay'],
  manga:          ['ebay', 'vinted'],
  toys:           ['ebay', 'vinted'],
  other:          ['ebay', 'vinted'],
}

// Default queries when user taps a category without typing (browse mode)
const CATEGORY_DEFAULT_QUERY: Record<string, string> = {
  vinyl:          'vinyl record LP',
  'video-games':  'jeu video physique console boite',
  'trading-cards':'pokemon card rare holo',
  manga:          'manga lot tome',
  toys:           'vintage toy figure collectible',
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const url = new URL(req.url)
    const rawQ = (url.searchParams.get('q') ?? '').slice(0, 200)
    const rawCategory = url.searchParams.get('category') ?? 'other'
    const category = Object.keys(CATEGORY_PLATFORMS).includes(rawCategory) ? rawCategory : 'other'
    const filtersRaw = url.searchParams.get('filters') ?? '{}'
    let filters: Record<string, string> = {}
    try { filters = JSON.parse(filtersRaw) } catch { /* malformed — use empty */ }
    const page = Math.max(1, parseInt(url.searchParams.get('page') ?? '1', 10) || 1)
    const pageSize = 20

    // Use default query for browse mode (no user query)
    const q = rawQ.trim() || CATEGORY_DEFAULT_QUERY[category] || category

    const platforms = CATEGORY_PLATFORMS[category] ?? ['ebay', 'vinted']

    // IGDB and Vinted don't support true pagination — only fetch them on page 1
    const [ebayResp, discogsResp, igdbResults, vintedResults] = await Promise.all([
      platforms.includes('ebay')    ? searchEbay(q, category, filters, page, pageSize) : Promise.resolve({ results: [], total: 0 }),
      platforms.includes('discogs') ? searchDiscogs(q, filters, page, pageSize)        : Promise.resolve({ results: [], total: 0 }),
      platforms.includes('igdb')    && page === 1 ? searchIGDB(q, filters)             : Promise.resolve([]),
      platforms.includes('vinted')  && page === 1 ? searchVinted(q, category, filters) : Promise.resolve([]),
    ])

    // Sum paginated totals for server-side load-more hint
    const totalCount = (ebayResp.total ?? 0) + (discogsResp.total ?? 0)

    // Interleave results for variety (not all eBay first)
    const allResults: UnifiedListing[] = []
    const buckets = [
      ebayResp.results,
      discogsResp.results,
      igdbResults,
      vintedResults,
    ].filter(b => b.length > 0)
    const maxLen = Math.max(...buckets.map(b => b.length))
    for (let i = 0; i < maxLen; i++) {
      for (const bucket of buckets) {
        if (bucket[i]) allResults.push(bucket[i])
      }
    }

    // Fetch price history for seen items
    const itemIds = allResults.map(r => r.id)
    const { data: priceHistory } = await supabase
      .from('price_snapshots')
      .select('item_id, price, currency, recorded_at')
      .in('item_id', itemIds)
      .order('recorded_at', { ascending: false })

    type PriceRow = { item_id: string; price: number; currency: string; recorded_at: string }
    const historyMap: Record<string, PriceRow[]> = {}
    for (const row of (priceHistory ?? []) as PriceRow[]) {
      if (!historyMap[row.item_id]) historyMap[row.item_id] = []
      historyMap[row.item_id].push(row)
    }

    const enrichedResults = allResults.map(r => {
      const history = historyMap[r.id] ?? []
      let priceChangePct: number | undefined
      if (history.length > 0 && r.price !== undefined) {
        const oldest = history[history.length - 1].price
        if (oldest > 0) priceChangePct = Math.round(((r.price - oldest) / oldest) * 100)
      }
      return {
        ...r,
        priceHistory: history.slice(0, 10).map(h => ({
          price: h.price, currency: h.currency, recordedAt: h.recorded_at,
        })),
        priceChangePct,
      }
    })

    // Save current prices in background (fire & forget)
    const snapshots = allResults
      .filter(r => r.price !== undefined)
      .map(r => ({
        item_id: r.id,
        platform: r.platform,
        title: r.title.slice(0, 255),
        price: r.price,
        currency: r.currency,
        url: r.url,
        condition: r.condition ?? null,
      }))
    // Insert price snapshots, skip if same item was already recorded in the last hour
    if (snapshots.length > 0) {
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString()
      supabase
        .from('price_snapshots')
        .select('item_id')
        .in('item_id', snapshots.map(s => s.item_id))
        .gte('recorded_at', oneHourAgo)
        .then(({ data: recent }) => {
          const recentIds = new Set((recent ?? []).map((r: { item_id: string }) => r.item_id))
          const toInsert = snapshots.filter(s => !recentIds.has(s.item_id))
          if (toInsert.length > 0) {
            supabase.from('price_snapshots').insert(toInsert).then(() => {}).catch(() => {})
          }
        })
        .catch(() => {})
    }

    // Price stats
    const prices = enrichedResults.filter(r => r.price !== undefined).map(r => r.price as number)
    const priceStats = prices.length > 0 ? {
      min: Math.min(...prices),
      max: Math.max(...prices),
      avg: Math.round(prices.reduce((a, b) => a + b, 0) / prices.length),
      count: enrichedResults.length,
      currency: 'EUR',
    } : undefined

    const body: SearchResponse = { results: enrichedResults, priceStats, totalCount }
    return new Response(JSON.stringify(body), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch {
    return new Response(JSON.stringify({ error: 'Internal server error', results: [] }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
