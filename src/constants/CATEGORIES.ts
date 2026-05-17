/*
 * Static category definitions used in both the Home and Discover tabs.
 *
 * CATEGORIES      — browsable product categories, each with an Ionicons
 *                   icon name, accent color, and default search keywords.
 * WISHLIST_COLORS — 10-swatch palette offered when creating a wishlist.
 * WISHLIST_ICONS  — 16 Ionicons names offered as wishlist icons.
 */

export interface Category {
  id: string;
  label: string;
  icon: string;
  color: string;
  // Pre-filled search query when the user browses the category without typing
  keywords: string;
}

export const CATEGORIES: Category[] = [
  { id: 'vinyl',          label: 'Vinyl & Music',   icon: 'musical-notes',             color: '#7C3AED', keywords: 'vinyl record LP album' },
  { id: 'video-games',    label: 'Jeux Vidéo',      icon: 'game-controller',            color: '#2563EB', keywords: 'jeu video physique console cartouche boite' },
  { id: 'trading-cards',  label: 'Trading Cards',   icon: 'layers',                     color: '#0891B2', keywords: 'trading card Pokemon Magic Yu-Gi-Oh' },
  { id: 'manga',          label: 'Manga & Comics',  icon: 'book',                       color: '#DC2626', keywords: 'manga comic book tome volume' },
  { id: 'toys',           label: 'Toys & Figures',  icon: 'cube',                       color: '#D97706', keywords: 'collectible toy figure vintage rare' },
  { id: 'other',          label: 'Autre',           icon: 'ellipsis-horizontal-circle', color: '#6B7280', keywords: '' },
];

export const WISHLIST_COLORS = [
  '#1C1C1E', '#EF4444', '#F97316', '#EAB308',
  '#22C55E', '#06B6D4', '#3B82F6', '#8B5CF6',
  '#EC4899', '#6B7280',
];

export const WISHLIST_ICONS = [
  'bookmark', 'star', 'heart', 'cart', 'gift',
  'trophy', 'flame', 'albums', 'pricetag', 'layers',
  'musical-notes', 'game-controller', 'book', 'cube', 'bag',
  'archive',
];
