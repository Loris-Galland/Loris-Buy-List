/*
 * Thin client for the Supabase Edge Function that aggregates search results
 * from multiple marketplaces (eBay, Discogs, IGDB, Vinted).
 *
 * Requires two env variables in .env at the project root:
 *   EXPO_PUBLIC_SUPABASE_URL      — your Supabase project URL
 *   EXPO_PUBLIC_SUPABASE_ANON_KEY — anon/public key
 *
 * When neither is set, isBackendConfigured() returns false and the Discover
 * screen degrades gracefully (empty results, no error alert shown).
 */

import { UnifiedListing, SearchResponse } from '@/types/listings'
import { PokemonCard, PokemonSearchResponse, PokemonSetSummary } from '@/types/pokemon'

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? ''
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? ''

// Used by the UI to conditionally show error alerts or "backend not set up" banners
export function isBackendConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)
}

export async function searchAll(
  q: string,
  category: string,
  filters: Record<string, string> = {},
  page = 1
): Promise<SearchResponse> {
  // Short-circuit before any network call if credentials are missing
  if (!isBackendConfigured()) {
    return { results: [], priceStats: undefined }
  }

  const params = new URLSearchParams({
    q: q.trim(),
    category,
    filters: JSON.stringify(filters),
    page: String(page),
  })

  const res = await fetch(`${SUPABASE_URL}/functions/v1/search?${params}`, {
    headers: {
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
    },
  })

  if (!res.ok) {
    const err = await res.text().catch(() => String(res.status))
    throw new Error(err)
  }

  return res.json()
}

export function pokemonCardToListing(card: PokemonCard): UnifiedListing {
  const tcgPrices = card.tcgplayer?.prices
  const tcgMarket = tcgPrices?.holofoil?.market
    ?? tcgPrices?.normal?.market
    ?? tcgPrices?.reverseHolofoil?.market
    ?? tcgPrices?.firstEditionHolofoil?.market
  const cmTrend = card.cardmarket?.prices?.trendPrice
  const price = tcgMarket ?? cmTrend
  const currency = tcgMarket != null ? 'USD' : 'EUR'
  const rarityPart = card.rarity ? `${card.rarity} · ` : ''

  return {
    id: `pokemontcg-${card.id}`,
    platform: 'pokemontcg',
    externalId: card.id,
    title: card.name,
    subtitle: `${rarityPart}${card.set.name} · #${card.number}`,
    price,
    currency,
    imageUrl: card.images.small,
    url: card.tcgplayer?.url
      ?? card.cardmarket?.url
      ?? `https://www.tcgplayer.com/search/all/product?q=${encodeURIComponent(card.name)}`,
    meta: {
      set: card.set,
      tcgplayer: card.tcgplayer,
      cardmarket: card.cardmarket,
      rarity: card.rarity,
      number: card.number,
    },
  }
}

export async function fetchPokemonSets(): Promise<PokemonSetSummary[]> {
  if (!isBackendConfigured()) return []
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/pokemon-sets`, {
      headers: { Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
    })
    if (!res.ok) return []
    const data: { sets: PokemonSetSummary[] } = await res.json()
    return data.sets ?? []
  } catch { return [] }
}

export async function searchPokemonCards(
  q: string,
  number?: string,
  setId?: string,
  setName?: string,
  page = 1,
  pageSize = 20,
  rarity?: string
): Promise<PokemonSearchResponse> {
  if (!isBackendConfigured()) return { cards: [], totalCount: 0 }

  const params = new URLSearchParams()
  if (q) params.set('q', q)
  if (number) params.set('number', number)
  if (setId) params.set('set', setId)
  if (setName) params.set('setname', setName)
  if (rarity) params.set('rarity', rarity)
  params.set('page', String(page))
  params.set('pageSize', String(pageSize))

  const res = await fetch(`${SUPABASE_URL}/functions/v1/pokemon-cards?${params}`, {
    headers: {
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
    },
  })

  if (!res.ok) return { cards: [] }
  return res.json()
}
