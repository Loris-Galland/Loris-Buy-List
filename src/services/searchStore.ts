/*
 * Micro-store for cross-tab navigation: the Home tab pre-fills a search
 * query by calling searchStore.set(), then navigates to the Discover tab.
 * Discover calls searchStore.consume() on focus to pick up the pending payload.
 *
 * Carries both the API query (keywords) and the categoryId so Discover can
 * activate the right category without leaking internal keywords into the search bar.
 *
 * Intentionally ephemeral (module-level variable) — does not survive app
 * restarts, which is the desired behaviour for this use case.
 */

interface SearchPayload {
  query: string
  categoryId?: string
}

let pending: SearchPayload | null = null

export const searchStore = {
  consume(): SearchPayload | null {
    const p = pending
    pending = null
    return p
  },
  set(query: string, categoryId?: string) {
    pending = { query, categoryId }
  },
}
