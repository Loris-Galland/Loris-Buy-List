/*
 * Client-side eBay Browse API adapter — stub only.
 *
 * NOTE: Currently unused in production — search is handled server-side by the
 * Supabase Edge Function (supabase/functions/search/ebay.ts) to keep API
 * credentials off the device. This file is kept as a reference only.
 *
 * The OAuth client-credentials flow requires a CLIENT_SECRET which must never
 * be embedded in client code (it would be readable in the app bundle). If you
 * need direct eBay access, proxy the token exchange through a backend.
 *
 * Required env variables:
 *   EXPO_PUBLIC_EBAY_CLIENT_ID  (public ID only — secret must stay server-side)
 */

import { EbayItemSummary } from '@/types';

const CLIENT_ID = process.env.EXPO_PUBLIC_EBAY_CLIENT_ID ?? '';

const AUTH_URL = 'https://api.ebay.com/identity/v1/oauth2/token';
const SEARCH_URL = 'https://api.ebay.com/buy/browse/v1/item_summary/search';

export function isConfigured(): boolean {
  return false; // Client-credentials flow requires a backend proxy — use the Supabase Edge Function
}

// Client-credentials token exchange cannot be done safely client-side (no secret).
async function getToken(): Promise<string> {
  throw new Error('eBay auth requires a backend proxy. Use supabase/functions/search/ebay.ts instead.');
}

export async function searchEbay(
  query: string,
  limit = 20
): Promise<EbayItemSummary[]> {
  if (!query.trim()) return [];
  const token = await getToken();

  const params = new URLSearchParams({
    q: query,
    limit: String(limit),
    sort: 'newlyListed',
  });

  const res = await fetch(`${SEARCH_URL}?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    throw new Error(`eBay search failed (${res.status})`);
  }

  const data = await res.json();
  return (data.itemSummaries ?? []) as EbayItemSummary[];
}
