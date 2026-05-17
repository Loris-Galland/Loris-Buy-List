/*
 * Core domain types for Buys List.
 *
 * Wishlist      — a named user-created collection (name, icon, color).
 * WishlistItem  — a saved listing inside a Wishlist; comes from a search result
 *                 (source: 'ebay') or is added manually (source: 'manual').
 * EbayItemSummary — raw shape returned by the eBay Buy Browse API, kept for the
 *                   legacy client-side services/ebay.ts adapter.
 * generateId    — lightweight ID generator (no UUID dependency needed).
 */

export interface Wishlist {
  id: string;
  name: string;
  icon: string;
  color: string;
  createdAt: string;
}

export interface WishlistItem {
  id: string;
  wishlistId: string;
  title: string;
  price?: string;
  currency?: string;
  imageUrl?: string;
  buyUrl: string;
  source: 'ebay' | 'pokemontcg' | 'manual';
  category: string;
  condition?: string;
  addedAt: string;
  notes?: string;
}

export interface EbayItemSummary {
  itemId: string;
  title: string;
  price?: { value: string; currency: string };
  thumbnailImages?: { imageUrl: string }[];
  image?: { imageUrl: string };
  itemWebUrl: string;
  condition?: string;
  seller?: { username: string; feedbackPercentage?: string };
}

// Uses Math.random + timestamp to avoid collisions without a UUID lib
export function generateId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}
