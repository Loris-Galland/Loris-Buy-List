/*
 * TypeScript types for the Pokémon TCG API (pokemontcg.io) responses.
 * Mirrors the shape returned by the pokemon-cards Edge Function.
 */

export interface PokemonSet {
  id: string
  name: string
  series: string
  printedTotal: number
  total: number
  releaseDate: string
  images: { symbol: string; logo: string }
}

export interface VariantPrices {
  low?: number
  mid?: number
  high?: number
  market?: number
  directLow?: number
}

export interface TcgPlayerPrices {
  normal?: VariantPrices
  holofoil?: VariantPrices
  reverseHolofoil?: VariantPrices
  firstEditionHolofoil?: VariantPrices
  firstEditionNormal?: VariantPrices
}

export interface CardMarketPrices {
  averageSellPrice?: number
  lowPrice?: number
  trendPrice?: number
  reverseHoloLow?: number
  reverseHoloTrend?: number
  avg1?: number
  avg7?: number
  avg30?: number
}

export interface PokemonCard {
  id: string
  name: string
  supertype: string
  subtypes?: string[]
  hp?: string
  number: string
  rarity?: string
  images: { small: string; large: string }
  set: PokemonSet
  tcgplayer?: {
    url: string
    updatedAt: string
    prices: TcgPlayerPrices
  }
  cardmarket?: {
    url: string
    updatedAt: string
    prices: CardMarketPrices
  }
}

export interface PokemonSearchResponse {
  cards: PokemonCard[]
  totalCount?: number
  page?: number
  pageSize?: number
  error?: string
}

export interface PokemonSetSummary {
  id: string
  name: string
  series: string
  releaseDate: string
  total: number
  images: { symbol: string; logo: string }
}

// Variant labels shown in the price breakdown UI
export const VARIANT_LABELS: Record<keyof TcgPlayerPrices, string> = {
  normal:                'Normal',
  holofoil:              'Holo',
  reverseHolofoil:       'Reverse Holo',
  firstEditionHolofoil:  '1ère éd. Holo',
  firstEditionNormal:    '1ère éd.',
}
