/*
 * Pokemon card search via the Pokémon TCG API (pokemontcg.io).
 *
 * Accepts:
 *   ?q=pikachu       — card name (wildcard appended automatically)
 *   ?number=025/102  — exact collector number (optional, use with set)
 *   ?set=base1       — set ID filter (optional)
 *   ?setname=Base    — set name filter (optional, wildcard appended)
 *   ?rarity=EX       — rarity filter using display name (mapped to API values)
 *   ?page=1          — page number
 *   ?pageSize=20     — results per page (max 100)
 *
 * When no search params are given, returns recent cards ordered by set release date.
 *
 * Returns: { cards: PokemonCard[], totalCount, page, pageSize }
 *
 * Env:
 *   POKEMON_TCG_API_KEY — optional; raises rate limit from 1000 to unlimited req/day
 */

import { corsHeaders } from '../_shared/cors.ts'

const API_KEY = Deno.env.get('POKEMON_TCG_API_KEY') ?? ''
const BASE = 'https://api.pokemontcg.io/v2'

const SELECT_FIELDS = [
  'id', 'name', 'supertype', 'subtypes', 'hp', 'number', 'rarity',
  'images', 'set', 'tcgplayer', 'cardmarket',
].join(',')

// Maps UI display names to pokemontcg.io API rarity values
const RARITY_MAP: Record<string, string> = {
  'Common':    'Common',
  'Uncommon':  'Uncommon',
  'Rare':      'Rare',
  'Rare Holo': 'Rare Holo',
  'EX':        'Rare Holo EX',
  'GX':        'Rare Holo GX',
  'V':         'Rare Holo V',
  'VMAX':      'Rare Holo VMAX',
  'VSTAR':     'Rare VSTAR',
  'LV.X':      'Rare Holo LV.X',
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const url = new URL(req.url)
    const q        = url.searchParams.get('q')?.trim() ?? ''
    const number   = url.searchParams.get('number')?.trim() ?? ''
    const setId    = url.searchParams.get('set')?.trim() ?? ''
    const setName  = url.searchParams.get('setname')?.trim() ?? ''
    const rarity   = url.searchParams.get('rarity')?.trim() ?? ''
    const page     = Math.max(1, parseInt(url.searchParams.get('page') ?? '1', 10) || 1)
    const pageSize = Math.min(100, Math.max(1, parseInt(url.searchParams.get('pageSize') ?? '20', 10) || 20))

    const reqHeaders: Record<string, string> = {}
    if (API_KEY) reqHeaders['X-Api-Key'] = API_KEY

    const isBrowse = !q && !number && !setId && !setName && !rarity

    // Browse mode: return recent cards from latest sets instead of returning empty
    if (isBrowse) {
      const apiUrl = `${BASE}/cards?orderBy=-set.releaseDate&page=${page}&pageSize=${pageSize}&select=${SELECT_FIELDS}`
      const res = await fetch(apiUrl, { headers: reqHeaders })
      if (!res.ok) {
        return new Response(JSON.stringify({ cards: [], totalCount: 0, page, pageSize, error: `API ${res.status}` }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }
      const data = await res.json()
      return new Response(JSON.stringify({
        cards: data.data ?? [],
        totalCount: data.totalCount ?? 0,
        page,
        pageSize,
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Search mode: build query parts
    const parts: string[] = []
    if (q)       parts.push(`name:${q}*`)
    if (number)  parts.push(`number:${number}`)
    if (setId)   parts.push(`set.id:${setId}`)
    if (setName) parts.push(`set.name:${setName}*`)
    if (rarity) {
      const mappedRarity = RARITY_MAP[rarity] ?? rarity
      parts.push(`rarity:"${mappedRarity}"`)
    }

    const apiUrl = `${BASE}/cards?q=${encodeURIComponent(parts.join(' '))}&page=${page}&pageSize=${pageSize}&select=${SELECT_FIELDS}`
    const res = await fetch(apiUrl, { headers: reqHeaders })

    if (!res.ok) {
      return new Response(JSON.stringify({ cards: [], totalCount: 0, page, pageSize, error: `API ${res.status}` }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const data = await res.json()
    return new Response(JSON.stringify({
      cards: data.data ?? [],
      totalCount: data.totalCount ?? 0,
      page,
      pageSize,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(JSON.stringify({ cards: [], error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
