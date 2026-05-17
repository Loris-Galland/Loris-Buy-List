/*
 * Types shared between the Discover screen and the Supabase search Edge Function.
 *
 * UnifiedListing   — the common shape every platform adapter (eBay, Discogs, IGDB,
 *                    Vinted) must normalise into before returning results.
 * PriceStats       — min/max/avg price summary computed over a result set.
 * SearchResponse   — envelope returned by /functions/v1/search.
 * FilterGroup      — a set of selectable filter chips for a given category.
 * CATEGORY_FILTERS — static map of category → FilterGroup[]; drives the filter UI
 *                    rendered by CategoryFilters.tsx.
 */

export type ListingPlatform = 'ebay' | 'discogs' | 'vinted' | 'igdb' | 'pokemontcg'

export interface PricePoint {
  price: number
  currency: string
  recordedAt: string
}

export interface UnifiedListing {
  id: string
  platform: ListingPlatform
  externalId: string
  title: string
  subtitle?: string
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
  // Percentage change vs oldest price snapshot; positive = gone up, negative = deal
  priceChangePct?: number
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

export interface FilterGroup {
  key: string
  label: string
  options: string[]
}

// Drives the chip-row filter UI in CategoryFilters.tsx per category
export const CATEGORY_FILTERS: Record<string, FilterGroup[]> = {
  vinyl: [
    { key: 'format',    label: 'Format', options: ['LP', 'CD', '7"', 'Cassette', 'Box Set'] },
    { key: 'genre',     label: 'Genre',  options: ['Rock', 'Electronic', 'Jazz', 'Hip-Hop', 'Classical', 'Pop', 'Punk', 'Soul', 'Reggae'] },
    { key: 'condition', label: 'État',   options: ['new', 'used'] },
  ],
  'video-games': [
    { key: 'console',   label: 'Console', options: ['PS5', 'PS4', 'PS3', 'PS2', 'PlayStation', 'Xbox Series', 'Xbox One', 'Xbox 360', 'Nintendo Switch', 'Wii', 'Wii U', 'N64', 'SNES', 'NES', 'Game Boy', 'GBA', 'DS', '3DS', 'Mega Drive', 'Saturn', 'Dreamcast'] },
    { key: 'condition', label: 'État',    options: ['Sealed', 'CIB', 'Loose', 'new', 'used'] },
    { key: 'type',      label: 'Type',    options: ['Jeu', 'Console', 'Accessoire'] },
  ],
  'trading-cards': [
    { key: 'game',      label: 'Jeu',    options: ['Pokémon', 'Yu-Gi-Oh'] },
    {
      key: 'rarity',
      label: 'Rareté',
      options: [
        // ── Base (tous sets) ──
        'Common', 'Uncommon', 'Rare', 'Rare Holo',
        // ── Ère Classique / EX-☆ (2003–2007) ──
        'Rare Holo EX', 'Rare Holo Star', 'Shining', 'Rare Shining',
        // ── Ère DP / Platinum (2007–2010) ──
        'Rare Holo LV.X', 'Rare Prime', 'LEGEND',
        // ── Ère BW (2011–2013) ──
        'Rare Ultra', 'Rare Secret',
        // ── Ère XY (2014–2016) ──
        'Rare BREAK', 'Rare ACE',
        // ── Ère SM (2017–2019) ──
        'Rare Holo GX', 'Rare Prism Star', 'Rare Rainbow',
        // ── Ère SWSH (2020–2022) ──
        'Rare Holo V', 'Rare Holo VMAX', 'Rare Holo VSTAR',
        'Amazing Rare', 'Radiant Rare',
        'Trainer Gallery Rare Holo', 'Trainer Gallery Rare Ultra', 'Trainer Gallery Rare Secret',
        // ── Ère SV / Écarlate & Violet (2023+) ──
        'Double Rare', 'Illustration Rare', 'Special Illustration Rare',
        'Hyper Rare', 'ACE SPEC Rare', 'Shiny Rare', 'Shiny Ultra Rare', 'Crown Rare',
      ],
    },
    { key: 'condition', label: 'État',   options: ['Near Mint', 'Excellent', 'Good', 'Played'] },
    { key: 'graded',    label: 'Gradée', options: ['PSA', 'BGS', 'CGC', 'Raw'] },
  ],
  manga: [
    { key: 'language',  label: 'Langue',  options: ['Français', 'Anglais', 'Japonais'] },
    { key: 'condition', label: 'État',    options: ['new', 'used'] },
  ],
  toys: [
    { key: 'franchise', label: 'Franchise', options: ['Bakugan', 'Transformers', 'Gundam', 'He-Man', 'GI Joe', 'Thundercats', 'Zoids'] },
    { key: 'condition', label: 'État',      options: ['MIB', 'Loose', 'Complete'] },
  ],
}
