/*
 * Local persistence layer built on expo-sqlite.
 *
 * Uses a single key-value table (`kv`) to store JSON blobs rather than a
 * relational schema — simple to query and easy to extend without migrations.
 *
 * Key namespaces:
 *   "wishlists"          → Wishlist[]          (one global list of all wishlists)
 *   "items_{id}"         → WishlistItem[]      (one key per wishlist)
 *   "notes"              → string              (free-form notepad text)
 *   "platform_accounts"  → Record<string, string> (platformId → username or URL)
 *
 * All public methods are async for API symmetry even though the underlying
 * SQLite calls are synchronous (expo-sqlite execSync / runSync).
 */

import * as SQLite from 'expo-sqlite';
import { Wishlist, WishlistItem } from '@/types';

const db = SQLite.openDatabaseSync('buyslist.db');

// Bootstrap: create the kv table if it doesn't exist yet
db.execSync(`
  CREATE TABLE IF NOT EXISTS kv (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  )
`);

// --- Internal helpers ---

function get(key: string): string | null {
  return db.getFirstSync<{ value: string }>('SELECT value FROM kv WHERE key = ?', [key])?.value ?? null;
}

function set(key: string, value: string): void {
  db.runSync('INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)', [key, value]);
}

function remove(key: string): void {
  db.runSync('DELETE FROM kv WHERE key = ?', [key]);
}

const WISHLISTS_KEY = 'wishlists';
const NOTES_KEY = 'notes';
const PLATFORM_ACCOUNTS_KEY = 'platform_accounts';
// Each wishlist gets its own key to avoid loading all items on every read
const itemsKey = (id: string) => `items_${id}`;

// --- Public API ---

export const storage = {
  async getWishlists(): Promise<Wishlist[]> {
    try {
      const raw = get(WISHLISTS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  // Upserts: updates in-place if id matches, appends otherwise
  async saveWishlist(wishlist: Wishlist): Promise<void> {
    const lists = await this.getWishlists();
    const idx = lists.findIndex(w => w.id === wishlist.id);
    if (idx >= 0) lists[idx] = wishlist;
    else lists.push(wishlist);
    set(WISHLISTS_KEY, JSON.stringify(lists));
  },

  // Also removes the associated items key so no orphaned data accumulates
  async deleteWishlist(id: string): Promise<void> {
    const lists = await this.getWishlists();
    set(WISHLISTS_KEY, JSON.stringify(lists.filter(w => w.id !== id)));
    remove(itemsKey(id));
  },

  async getItems(wishlistId: string): Promise<WishlistItem[]> {
    try {
      const raw = get(itemsKey(wishlistId));
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  // Deduplicates by id — safe to call multiple times for the same listing
  async addItem(item: WishlistItem): Promise<void> {
    const items = await this.getItems(item.wishlistId);
    if (items.some(i => i.id === item.id)) return;
    items.unshift(item); // newest first
    set(itemsKey(item.wishlistId), JSON.stringify(items));
  },

  async removeItem(wishlistId: string, itemId: string): Promise<void> {
    const items = await this.getItems(wishlistId);
    set(itemsKey(wishlistId), JSON.stringify(items.filter(i => i.id !== itemId)));
  },

  async getItemCount(wishlistId: string): Promise<number> {
    const result = db.getFirstSync<{ cnt: number }>(
      'SELECT COALESCE(json_array_length(value), 0) AS cnt FROM kv WHERE key = ?',
      [itemsKey(wishlistId)],
    )
    return result?.cnt ?? 0
  },

  async getNotes(): Promise<string> {
    return get(NOTES_KEY) ?? '';
  },

  async saveNotes(text: string): Promise<void> {
    set(NOTES_KEY, text);
  },

  async getPlatformAccounts(): Promise<Record<string, string>> {
    try {
      const raw = get(PLATFORM_ACCOUNTS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  },

  async savePlatformAccount(platformId: string, value: string): Promise<void> {
    const accounts = await this.getPlatformAccounts();
    if (value.trim()) accounts[platformId] = value.trim();
    else delete accounts[platformId];
    set(PLATFORM_ACCOUNTS_KEY, JSON.stringify(accounts));
  },
};
