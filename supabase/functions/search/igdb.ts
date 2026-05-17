import { UnifiedListing } from '../_shared/types.ts'

const CLIENT_ID = Deno.env.get('IGDB_CLIENT_ID') ?? ''
const CLIENT_SECRET = Deno.env.get('IGDB_CLIENT_SECRET') ?? ''

let igdbToken: { token: string; expiresAt: number } | null = null

async function getToken(): Promise<string> {
  if (igdbToken && Date.now() < igdbToken.expiresAt) return igdbToken.token
  const res = await fetch(
    `https://id.twitch.tv/oauth2/token?client_id=${CLIENT_ID}&client_secret=${CLIENT_SECRET}&grant_type=client_credentials`,
    { method: 'POST' }
  )
  const data = await res.json()
  igdbToken = { token: data.access_token, expiresAt: Date.now() + (data.expires_in - 120) * 1000 }
  return igdbToken.token
}

// IGDB platform IDs (partial)
const PLATFORM_ID: Record<string, number> = {
  'PS5': 167, 'PS4': 48, 'PS3': 9, 'PS2': 8, 'PlayStation': 7,
  'Xbox Series': 169, 'Xbox One': 49, 'Xbox 360': 12,
  'Nintendo Switch': 130, 'Wii U': 41, 'Wii': 5,
  'N64': 4, 'SNES': 19, 'NES': 18,
  'Game Boy': 33, 'GBA': 24, 'DS': 20, '3DS': 37,
  'Mega Drive': 29, 'Saturn': 32, 'Dreamcast': 23,
  'PC': 6,
}

export async function searchIGDB(
  q: string,
  filters: Record<string, string>
): Promise<UnifiedListing[]> {
  if (!CLIENT_ID || !CLIENT_SECRET) return []
  try {
    const token = await getToken()

    let platformFilter = ''
    if (filters.platform && PLATFORM_ID[filters.platform]) {
      platformFilter = ` & platforms = (${PLATFORM_ID[filters.platform]})`
    }

    const safeQ = q.replace(/"/g, '\\"').slice(0, 200)
    const body = `search "${safeQ}"; fields name,cover.url,summary,first_release_date,rating,genres.name,platforms.name,slug; where version_parent = null${platformFilter}; limit 10;`

    const res = await fetch('https://api.igdb.com/v4/games', {
      method: 'POST',
      headers: {
        'Client-ID': CLIENT_ID,
        Authorization: `Bearer ${token}`,
        'Content-Type': 'text/plain',
      },
      body,
    })
    if (!res.ok) return []
    const games = await res.json()

    return games.map((g: Record<string, unknown>): UnifiedListing => {
      const cover = g.cover as { url: string } | undefined
      const genres = g.genres as { name: string }[] | undefined
      const platforms = g.platforms as { name: string }[] | undefined
      const imageUrl = cover?.url
        ? `https:${cover.url.replace('t_thumb', 't_cover_big')}`
        : undefined

      return {
        id: `igdb:${g.id}`,
        platform: 'igdb',
        externalId: String(g.id),
        title: String(g.name ?? ''),
        subtitle: platforms?.map(p => p.name).join(' / '),
        price: undefined,
        currency: 'EUR',
        imageUrl,
        description: typeof g.summary === 'string' ? g.summary.slice(0, 200) : undefined,
        url: `https://www.igdb.com/games/${g.slug ?? ''}`,
        meta: {
          rating: typeof g.rating === 'number' ? Math.round(g.rating) : undefined,
          platform: platforms?.map(p => p.name).join(', '),
          genre: genres?.map(g => g.name),
          releaseDate: typeof g.first_release_date === 'number'
            ? new Date(g.first_release_date * 1000).toISOString()
            : undefined,
        },
      }
    })
  } catch {
    return []
  }
}
