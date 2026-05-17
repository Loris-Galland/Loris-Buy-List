/*
 * External platform configurations used in the Discover tab footer.
 *
 * Each entry generates a deep-link button that opens the platform's search
 * page with the current query pre-filled. Shown after results (or when the
 * backend is not configured) so the user can always search elsewhere.
 */

export interface Platform {
  id: string;
  name: string;
  color: string;
  bgColor: string;
  // Returns a ready-to-open URL for a given search query
  searchUrl: (q: string) => string;
}

export const PLATFORMS: Platform[] = [
  {
    id: 'leboncoin',
    name: 'Leboncoin',
    color: '#FF6E14',
    bgColor: '#FFF4EE',
    searchUrl: q => `https://www.leboncoin.fr/recherche?text=${encodeURIComponent(q)}`,
  },
  {
    id: 'amazon',
    name: 'Amazon',
    color: '#FF9900',
    bgColor: '#FFFBF0',
    searchUrl: q => `https://www.amazon.fr/s?k=${encodeURIComponent(q)}`,
  },
  {
    id: 'vinted',
    name: 'Vinted',
    color: '#09B1BA',
    bgColor: '#F0FAFA',
    searchUrl: q => `https://www.vinted.fr/catalog?search_text=${encodeURIComponent(q)}`,
  },
  {
    id: 'fnac',
    name: 'Fnac',
    color: '#C8960C',
    bgColor: '#FFFBEC',
    searchUrl: q => `https://www.fnac.com/SearchResult/ResultSet.aspx?Search=${encodeURIComponent(q)}&SCat=0`,
  },
  {
    id: 'cdiscount',
    name: 'Cdiscount',
    color: '#003087',
    bgColor: '#EFF4FF',
    searchUrl: q => `https://www.cdiscount.com/search/10/${encodeURIComponent(q)}.html`,
  },
  {
    id: 'rakuten',
    name: 'Rakuten',
    color: '#BF0000',
    bgColor: '#FFF0F0',
    searchUrl: q => `https://fr.shopping.rakuten.com/search/${encodeURIComponent(q)}`,
  },
  {
    id: 'ebay-web',
    name: 'eBay',
    color: '#E53238',
    bgColor: '#FFF0F0',
    searchUrl: q => `https://www.ebay.fr/sch/i.html?_nkw=${encodeURIComponent(q)}`,
  },
  {
    id: 'pricecharting',
    name: 'PriceCharting',
    color: '#2563EB',
    bgColor: '#EFF6FF',
    searchUrl: q => `https://www.pricecharting.com/search-products?q=${encodeURIComponent(q)}`,
  },
];
