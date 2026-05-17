export type ListingPlatform = 'ebay' | 'discogs' | 'vinted' | 'igdb'

export interface PricePoint {
  price: number
  currency: string
  recordedAt: string
}

export interface UnifiedListing {
  id: string                 // "{platform}:{externalId}"
  platform: ListingPlatform
  externalId: string
  title: string
  subtitle?: string          // artist for music, console for games
  price?: number
  currency: string
  imageUrl?: string
  condition?: string
  description?: string
  url: string
  seller?: {
    name: string
    rating?: number
    location?: string
  }
  location?: string
  listedAt?: string
  priceHistory?: PricePoint[]
  priceChangePct?: number    // negative = cheaper than before
  meta?: Record<string, unknown>
}

export interface PriceStats {
  min: number
  max: number
  avg: number
  count: number
  currency: string
}

export interface SearchResponse {
  results: UnifiedListing[]
  priceStats?: PriceStats
  totalCount?: number
}
