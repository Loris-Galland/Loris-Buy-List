/*
 * Lists all Pokémon TCG sets from pokemontcg.io, sorted newest first.
 * Used by the set picker in the Discover screen.
 *
 * Returns: { sets: PokemonSetSummary[] }
 *
 * Env:
 *   POKEMON_TCG_API_KEY — optional; raises rate limit
 */

import { corsHeaders } from '../_shared/cors.ts'

const API_KEY = Deno.env.get('POKEMON_TCG_API_KEY') ?? ''
const BASE = 'https://api.pokemontcg.io/v2'

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const headers: Record<string, string> = {}
    if (API_KEY) headers['X-Api-Key'] = API_KEY

    const res = await fetch(
      `${BASE}/sets?orderBy=-releaseDate&pageSize=250&select=id,name,series,releaseDate,total,images`,
      { headers }
    )

    if (!res.ok) {
      return new Response(JSON.stringify({ sets: [] }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const data = await res.json()
    return new Response(JSON.stringify({ sets: data.data ?? [] }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(JSON.stringify({ sets: [], error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
