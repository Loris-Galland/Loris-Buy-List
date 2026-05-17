# Buys List

A mobile app (iOS, Android, web) to discover, compare, and save collectibles across multiple resale platforms.

> **Work in progress** — first version, things are still moving.

---

## What is it?

At the start I just wanted a place where I could save all the things I want to buy — vinyls, retro games, Pokémon cards, mangas, whatever — and just have them all in one list instead of twenty browser tabs. But then I thought it'd be even better if at the same time I could check and compare the prices across the different platforms, see if a deal is actually a deal compared to usual prices, and save stuff to a wishlist directly from the search results.

So basically it's a wishlist app that also aggregates listings from multiple marketplaces in one place, with price history so you can tell when something is actually worth buying.

---

## What's in it so far

### Home

- Category chips to jump straight into a browse search
- Quick-access search pill + card scanner shortcut
- Preview of your most recent wishlists with item counts

### Discover

- Search by keyword or browse by category
- **Vinyl** — format, genre, condition filters + artist and year search
- **Video Games** — console, condition, type filters
- **Trading Cards** — Pokémon and Yu-Gi-Oh only
  - Filter by rarity — all eras covered (see list below)
  - Physical card scanner
  - In results: expandable price breakdown per card with TCGPlayer and CardMarket buttons (same as the scanner)
- **Manga** — language and condition filters
- **Toys** — franchise and condition filters
- Skeleton loading cards while results come in
- Pagination (20 per page) + load more from server (eBay, Discogs)
- Price stats bar (min / avg / max) across results

**Pokémon rarities — all eras:**
Common, Uncommon, Rare, Rare Holo · Rare Holo EX, Rare Holo Star, Shining, Rare Shining · Rare Holo LV.X, Rare Prime, LEGEND · Rare Ultra, Rare Secret · Rare BREAK, Rare ACE · Rare Holo GX, Rare Prism Star, Rare Rainbow · Rare Holo V, Rare Holo VMAX, Rare Holo VSTAR, Amazing Rare, Radiant Rare, Trainer Gallery Rare Holo/Ultra/Secret · Double Rare, Illustration Rare, Special Illustration Rare, Hyper Rare, ACE SPEC Rare, Shiny Rare, Shiny Ultra Rare, Crown Rare

### My Lists

- Create, browse and delete wishlists
- Add items manually or directly from search results
- Fully local — no account needed

### Notes + Profile

- Free-form notepad saved locally
- Link your platform accounts (eBay, Vinted, Discogs…)

### Price history

- Every search silently records prices in Supabase
- Lets you see how a listing's price has changed over time

---

## Tech stack

| Layer            | Tool                                       |
| ---------------- | ------------------------------------------ |
| Mobile framework | Expo SDK ~54 + expo-router                 |
| Language         | TypeScript (strict)                        |
| UI               | React Native                               |
| Animations       | react-native-reanimated ~4.1               |
| Local storage    | expo-sqlite                                |
| Backend          | Supabase Edge Functions (Deno)             |
| Cloud database   | Supabase (PostgreSQL) — price history only |
| Testing          | jest-expo + @testing-library/react-native  |

---

## Getting started

### Option 1 — Docker (quick web preview)

```bash
# Create a .env file at the root (optional — app works without it)
# EXPO_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
# EXPO_PUBLIC_SUPABASE_ANON_KEY=...

docker compose up
```

Then open [http://localhost:8081](http://localhost:8081).

> Docker only covers the web target. For iOS/Android use Option 2.

### Option 2 — Local dev

```bash
npm install
npm start              # starts Expo dev server + QR code
```

| Command           | Target                     |
| ----------------- | -------------------------- |
| `npm run web`     | Browser                    |
| `npm run android` | Android emulator           |
| `npm run ios`     | iOS simulator (macOS only) |

Scan the QR code with [Expo Go](https://expo.dev/client) to test on a real device.

---

## Environment variables

Create a `.env` file at the root of the project with the variables you need.

| Variable                        | Purpose              |
| ------------------------------- | -------------------- |
| `EXPO_PUBLIC_SUPABASE_URL`      | Supabase project URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Supabase public key  |

The app works without any of these — wishlists and manual adds are fully offline. You just won't get live search results.

---

## Supabase setup

The backend lives in `supabase/`. You'll need the [Supabase CLI](https://supabase.com/docs/guides/cli).

```bash
# 1. Create a project at https://supabase.com and grab its ref

npx supabase login
npx supabase link --project-ref <your-project-ref>

# 2. Create the price_snapshots table
npx supabase db push

# 3. Set API secrets for the Edge Functions
npx supabase secrets set \
  EBAY_CLIENT_ID=... \
  EBAY_CLIENT_SECRET=... \
  DISCOGS_TOKEN=... \
  IGDB_CLIENT_ID=... \
  IGDB_CLIENT_SECRET=... \
  POKEMON_TCG_API_KEY=...

# 4. Deploy the functions
npm run sb:deploy
```

---

## Project structure

```
buyslist/
├── app/                # expo-router routes (file name = URL path)
│   └── (tabs)/         # Tabs: Home / Discover / My Lists / Notes / Profile
├── src/
│   ├── components/     # Reusable UI components
│   ├── services/       # API clients, local storage, stores
│   ├── types/          # Shared TypeScript interfaces
│   ├── constants/      # Static data (categories, platforms)
│   └── __tests__/      # Unit tests (pure logic only)
└── supabase/
    ├── functions/      # Deno Edge Functions (search, price-track, pokemon-cards…)
    └── migrations/     # PostgreSQL schema
```

Every file in `src/` starts with a block comment describing its purpose.

---

## Tests

```bash
npm test              # run once
npm run test:watch    # watch mode
```

Tests cover pure logic (constants, services, utils) — no running app or backend needed.

---

## Adding a new search platform

1. Create a Deno adapter in `supabase/functions/search/<platform>.ts` that returns `{ results: UnifiedListing[], total: number }`
2. Register it in `CATEGORY_PLATFORMS` in `supabase/functions/search/index.ts`
3. Add a display entry in `PLATFORM_META` in `src/components/ListingCard.tsx`
4. Add a deep-link entry in `src/constants/PLATFORMS.ts`

The `UnifiedListing` type in `src/types/listings.ts` is the contract every adapter must satisfy.
