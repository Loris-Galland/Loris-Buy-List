import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Alert,
  FlatList,
  Linking,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { SkeletonListingCard } from '@/components/SkeletonCard'

import CategoryCard from '@/components/CategoryCard'
import ListingCard from '@/components/ListingCard'
import CategoryFilters from '@/components/CategoryFilters'
import AddToWishlistModal from '@/components/AddToWishlistModal'
import PokemonSetPicker from '@/components/PokemonSetPicker'
import { CATEGORIES } from '@/constants/CATEGORIES'
import { PLATFORMS } from '@/constants/PLATFORMS'
import { searchAll, searchPokemonCards, pokemonCardToListing, isBackendConfigured } from '@/services/api'
import { searchStore } from '@/services/searchStore'
import { UnifiedListing, PriceStats } from '@/types/listings'
import { PokemonSetSummary } from '@/types/pokemon'

const PAGE_SIZE = 20

type SortKey = 'relevance' | 'price_asc' | 'price_desc' | 'date_desc'
const SORT_LABELS: Record<SortKey, string> = {
  relevance:  'Pertinence',
  price_asc:  'Prix ↑',
  price_desc: 'Prix ↓',
  date_desc:  'Plus récent',
}

function interleave<T>(a: T[], b: T[]): T[] {
  const out: T[] = []
  const len = Math.max(a.length, b.length)
  for (let i = 0; i < len; i++) {
    if (a[i] !== undefined) out.push(a[i])
    if (b[i] !== undefined) out.push(b[i])
  }
  return out
}

async function fetchSuggestions(q: string): Promise<string[]> {
  if (q.trim().length < 2) return []
  try {
    const res = await fetch(`https://duckduckgo.com/ac/?q=${encodeURIComponent(q)}&kl=fr-fr`)
    const data: { phrase: string }[] = await res.json()
    return data.slice(0, 7).map(d => d.phrase)
  } catch { return [] }
}

export default function DiscoverScreen() {
  const insets = useSafeAreaInsets()
  const router = useRouter()

  // Core search state
  const [query, setQuery] = useState('')
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null)
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [results, setResults] = useState<UnifiedListing[]>([])
  const [priceStats, setPriceStats] = useState<PriceStats | undefined>()
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [selectedItem, setSelectedItem] = useState<UnifiedListing | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Trading-cards advanced search
  const [selectedSet, setSelectedSet] = useState<PokemonSetSummary | null>(null)
  const [showSetPicker, setShowSetPicker] = useState(false)
  const [cardNumber, setCardNumber] = useState('')
  const [priceMin, setPriceMin] = useState('')
  const [priceMax, setPriceMax] = useState('')

  // Vinyl advanced search
  const [vinylArtist, setVinylArtist] = useState('')
  const [vinylYear, setVinylYear] = useState('')

  // Pagination & sort
  const [displayPage, setDisplayPage] = useState(1)
  const [sortBy, setSortBy] = useState<SortKey>('relevance')
  const [pokemonTotalCount, setPokemonTotalCount] = useState<number | undefined>()
  const [pokemonApiPage, setPokemonApiPage] = useState(1)

  // Server-side load-more (eBay + Discogs pagination)
  const [serverPage, setServerPage] = useState(1)
  const [serverTotal, setServerTotal] = useState<number | undefined>()

  // ─── Derived values ─────────────────────────────────────────────────────────
  const sortedResults = useMemo(() => {
    if (sortBy === 'relevance') return results
    const arr = [...results]
    if (sortBy === 'price_asc')
      return arr.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity))
    if (sortBy === 'price_desc')
      return arr.sort((a, b) => (b.price ?? -Infinity) - (a.price ?? -Infinity))
    // date_desc: Pokémon cards by set.releaseDate, others by listedAt
    return arr.sort((a, b) => {
      const da = ((a.meta?.set as any)?.releaseDate ?? a.listedAt ?? '')
      const db = ((b.meta?.set as any)?.releaseDate ?? b.listedAt ?? '')
      return db.localeCompare(da)
    })
  }, [results, sortBy])

  const totalPages = Math.ceil(sortedResults.length / PAGE_SIZE)
  const displayResults = sortedResults.slice((displayPage - 1) * PAGE_SIZE, displayPage * PAGE_SIZE)
  const pokemonLoadedCount = results.filter(r => r.platform === 'pokemontcg').length
  const hasMorePokemon =
    activeCategoryId === 'trading-cards' &&
    pokemonTotalCount !== undefined &&
    pokemonLoadedCount < pokemonTotalCount
  const nonPokemonCount = results.filter(r => r.platform !== 'pokemontcg').length
  // Only show server-side load more for non-trading-card categories (trading-cards uses pokemontcg pagination)
  const hasMoreResults =
    activeCategoryId !== 'trading-cards' &&
    serverTotal !== undefined &&
    serverTotal > 0 &&
    nonPokemonCount < serverTotal &&
    !loading

  // ─── Helpers ────────────────────────────────────────────────────────────────
  const resetTcgState = () => {
    setSelectedSet(null)
    setCardNumber('')
    setPriceMin('')
    setPriceMax('')
    setDisplayPage(1)
    setPokemonTotalCount(undefined)
    setPokemonApiPage(1)
    setSortBy('relevance')
  }

  // Builds filters including vinyl artist/year inputs
  const buildFilters = (base: Record<string, string>, catId: string | null): Record<string, string> => {
    if (catId !== 'vinyl') return base
    const ext = { ...base }
    if (vinylArtist.trim()) ext.artist = vinylArtist.trim()
    if (vinylYear.trim()) ext.year = vinylYear.trim()
    return ext
  }

  // ─── Focus handler ───────────────────────────────────────────────────────────
  useFocusEffect(
    useCallback(() => {
      const pending = searchStore.consume()
      if (pending) {
        setQuery(pending.categoryId ? '' : pending.query)
        setActiveCategoryId(pending.categoryId ?? null)
        setSuggestions([])
        setFilters({})
        runSearch(pending.query, pending.categoryId ?? null, {})
      }
    }, [])
  )

  // ─── Suggestion debounce ────────────────────────────────────────────────────
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (query.trim().length < 2) { setSuggestions([]); return }
    debounceRef.current = setTimeout(async () => {
      setSuggestions(await fetchSuggestions(query))
    }, 320)
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  }, [query])

  // ─── Search ─────────────────────────────────────────────────────────────────
  const runSearch = async (
    q: string,
    categoryId: string | null,
    activeFilters: Record<string, string>
  ) => {
    setSuggestions([])
    setLoading(true)
    setSearched(true)
    setResults([])
    setPriceStats(undefined)
    setDisplayPage(1)
    setPokemonTotalCount(undefined)
    setPokemonApiPage(1)
    setServerPage(1)
    setServerTotal(undefined)
    try {
      const isTradingCards = categoryId === 'trading-cards'
      const skipPokemon = activeFilters['game'] === 'Yu-Gi-Oh'
      const rarity = activeFilters['rarity'] || undefined

      const [{ results: items, priceStats: stats, totalCount: serverCount }, pokemonResp] = await Promise.all([
        searchAll(q, categoryId ?? 'other', activeFilters),
        // Always call pokemontcg for trading-cards; browse mode (empty q) now returns recent cards
        isTradingCards && !skipPokemon
          ? searchPokemonCards(q, cardNumber || undefined, selectedSet?.id || undefined, undefined, 1, 20, rarity)
          : Promise.resolve({ cards: [], totalCount: 0 }),
      ])

      if (serverCount !== undefined) setServerTotal(serverCount)
      if (pokemonResp.totalCount !== undefined) setPokemonTotalCount(pokemonResp.totalCount)

      const pokemonListings = (pokemonResp.cards ?? []).map(pokemonCardToListing)
      let merged = isTradingCards ? interleave(pokemonListings, items) : items

      const minVal = priceMin ? parseFloat(priceMin) : undefined
      const maxVal = priceMax ? parseFloat(priceMax) : undefined
      if (minVal !== undefined || maxVal !== undefined) {
        merged = merged.filter(r => {
          if (r.price === undefined) return minVal === undefined
          if (minVal !== undefined && r.price < minVal) return false
          if (maxVal !== undefined && r.price > maxVal) return false
          return true
        })
      }

      setResults(merged)
      setPriceStats(stats)
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Erreur inconnue'
      if (isBackendConfigured()) Alert.alert('Recherche échouée', msg)
    } finally {
      setLoading(false)
    }
  }

  const loadMorePokemon = async () => {
    const nextPage = pokemonApiPage + 1
    setPokemonApiPage(nextPage)
    setLoading(true)
    try {
      const resp = await searchPokemonCards(
        query, cardNumber || undefined, selectedSet?.id || undefined, undefined, nextPage,
        20, filters['rarity'] || undefined
      )
      const newListings = (resp.cards ?? []).map(pokemonCardToListing)
      setResults(prev => [...prev, ...newListings])
      if (resp.totalCount !== undefined) setPokemonTotalCount(resp.totalCount)
    } catch { /* silent */ }
    finally { setLoading(false) }
  }

  const loadMoreResults = async () => {
    const nextPage = serverPage + 1
    setServerPage(nextPage)
    setLoading(true)
    try {
      const extFilters = buildFilters(filters, activeCategoryId)
      const { results: more } = await searchAll(query, activeCategoryId ?? 'other', extFilters, nextPage)
      let filtered = more
      const minVal = priceMin ? parseFloat(priceMin) : undefined
      const maxVal = priceMax ? parseFloat(priceMax) : undefined
      if (minVal !== undefined || maxVal !== undefined) {
        filtered = filtered.filter(r => {
          if (r.price === undefined) return minVal === undefined
          if (minVal !== undefined && r.price < minVal) return false
          if (maxVal !== undefined && r.price > maxVal) return false
          return true
        })
      }
      setResults(prev => [...prev, ...filtered])
    } catch { /* silent */ }
    finally { setLoading(false) }
  }

  // ─── Handlers ───────────────────────────────────────────────────────────────
  const handleSubmit = () => {
    if (!query.trim() && !activeCategoryId && !cardNumber.trim() && !selectedSet) return
    if (debounceRef.current) clearTimeout(debounceRef.current)
    setSuggestions([])
    runSearch(query, activeCategoryId, buildFilters(filters, activeCategoryId))
  }

  const handleSuggestionPress = (s: string) => {
    setQuery(s)
    setSuggestions([])
    runSearch(s, activeCategoryId, buildFilters(filters, activeCategoryId))
  }

  const handleCategoryPress = (catId: string, keywords: string, label: string) => {
    setQuery('')
    setActiveCategoryId(catId)
    setFilters({})
    setSuggestions([])
    setVinylArtist('')
    setVinylYear('')
    resetTcgState()
    runSearch(keywords || label, catId, {})
  }

  const handleFilterChange = (newFilters: Record<string, string>) => {
    setFilters(newFilters)
    if (searched) runSearch(query, activeCategoryId, buildFilters(newFilters, activeCategoryId))
  }

  const handleBack = () => {
    setQuery('')
    setSuggestions([])
    setResults([])
    setPriceStats(undefined)
    setSearched(false)
    setActiveCategoryId(null)
    setFilters({})
    setVinylArtist('')
    setVinylYear('')
    setServerPage(1)
    setServerTotal(undefined)
    resetTcgState()
  }

  const handleClear = () => {
    setQuery('')
    setSuggestions([])
    setDisplayPage(1)
    if (activeCategoryId) {
      runSearch('', activeCategoryId, buildFilters(filters, activeCategoryId))
    } else {
      setResults([])
      setPriceStats(undefined)
      setSearched(false)
    }
  }

  // ─── Sub-components ─────────────────────────────────────────────────────────
  const PriceStatsBar = () => {
    if (!priceStats || results.length === 0) return null
    const fmt = (n: number) =>
      n.toLocaleString('fr-FR', { style: 'currency', currency: priceStats.currency, maximumFractionDigits: 0 })
    return (
      <View style={styles.statsBar}>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Min</Text>
          <Text style={styles.statValue}>{fmt(priceStats.min)}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Moy.</Text>
          <Text style={[styles.statValue, styles.statAvg]}>{fmt(priceStats.avg)}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Max</Text>
          <Text style={styles.statValue}>{fmt(priceStats.max)}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Annonces</Text>
          <Text style={styles.statValue}>{priceStats.count}</Text>
        </View>
      </View>
    )
  }

  const PlatformLinksFooter = () => (
    <View style={styles.platformFooter}>
      <Text style={styles.platformFooterLabel}>Chercher aussi sur</Text>
      {PLATFORMS.map(p => (
        <TouchableOpacity
          key={p.id}
          style={[styles.platformRow, { borderLeftColor: p.color }]}
          activeOpacity={0.75}
          onPress={() => Linking.openURL(p.searchUrl(query || ''))}
        >
          <View style={[styles.platformDot, { backgroundColor: p.color }]} />
          <Text style={styles.platformName}>{p.name}</Text>
          {query ? (
            <Text style={styles.platformHint} numberOfLines={1}>Rechercher "{query}"</Text>
          ) : (
            <Text style={styles.platformHint}>Ouvrir la plateforme</Text>
          )}
          <Ionicons name="open-outline" size={15} color="#C7C7CC" />
        </TouchableOpacity>
      ))}
    </View>
  )

  const ResultsHeader = () => (
    <>
      {activeCategoryId && (
        <CategoryFilters
          categoryId={activeCategoryId}
          filters={filters}
          onChange={handleFilterChange}
        />
      )}
      <PriceStatsBar />
      {!isBackendConfigured() && (
        <View style={styles.configNote}>
          <Ionicons name="information-circle-outline" size={15} color="#8E8E93" />
          <Text style={styles.configNoteText}>
            Configure Supabase dans .env pour voir les vraies annonces
          </Text>
        </View>
      )}
      {/* Sort chips */}
      {results.length > 0 && (
        <View style={styles.sortRow}>
          {(Object.keys(SORT_LABELS) as SortKey[]).map(opt => (
            <TouchableOpacity
              key={opt}
              style={[styles.sortChip, sortBy === opt && styles.sortChipActive]}
              onPress={() => { setSortBy(opt); setDisplayPage(1) }}
              activeOpacity={0.75}
            >
              <Text style={[styles.sortChipText, sortBy === opt && styles.sortChipTextActive]}>
                {SORT_LABELS[opt]}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
      {/* Total count */}
      {sortedResults.length > 0 && (
        <View style={styles.resultsCountRow}>
          <Text style={styles.resultsLabel}>
            {sortedResults.length} résultat{sortedResults.length > 1 ? 's' : ''}
          </Text>
          {activeCategoryId === 'trading-cards' && pokemonTotalCount !== undefined && pokemonTotalCount > pokemonLoadedCount && (
            <Text style={styles.moreHint}>
              · {pokemonTotalCount.toLocaleString('fr-FR')} cartes Pokémon au total
            </Text>
          )}
          {activeCategoryId !== 'trading-cards' && serverTotal !== undefined && serverTotal > nonPokemonCount && (
            <Text style={styles.moreHint}>
              · {serverTotal.toLocaleString('fr-FR')} au total
            </Text>
          )}
        </View>
      )}
    </>
  )

  // ─── Render ─────────────────────────────────────────────────────────────────
  return (
    <View style={[styles.safe, { paddingTop: insets.top }]}>
      {/* Search bar */}
      <View style={styles.searchOuter}>
        <View style={styles.searchBarRow}>
          <View style={[styles.searchBar, { flex: 1 }]}>
            {searched ? (
              <TouchableOpacity onPress={handleBack} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Ionicons name="arrow-back" size={20} color="#1C1C1E" />
              </TouchableOpacity>
            ) : (
              <Ionicons name="search" size={18} color="#8E8E93" />
            )}
            <TextInput
              style={styles.input}
              placeholder={activeCategoryId === 'trading-cards' ? 'Nom de la carte…' : activeCategoryId ? 'Affiner la recherche…' : 'Rechercher un objet…'}
              placeholderTextColor="#C7C7CC"
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={handleSubmit}
              returnKeyType="search"
              autoCorrect={false}
              autoCapitalize="none"
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={handleClear} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Ionicons name="close-circle" size={18} color="#C7C7CC" />
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.goBtn} onPress={handleSubmit}>
              <Text style={styles.goBtnText}>Go</Text>
            </TouchableOpacity>
          </View>
          {activeCategoryId === 'trading-cards' && (
            <TouchableOpacity
              style={styles.scanIconBtn}
              activeOpacity={0.8}
              onPress={() => router.push('/card-scanner' as any)}
            >
              <Ionicons name="scan" size={20} color="#fff" />
            </TouchableOpacity>
          )}
        </View>

        {/* Trading Cards advanced search */}
        {activeCategoryId === 'trading-cards' && (
          <View style={styles.tcgAdvanced}>
            {/* Row 1: set picker + card number */}
            <View style={styles.tcgRow}>
              <TouchableOpacity
                style={[styles.tcgField, { flex: 1 }]}
                onPress={() => setShowSetPicker(true)}
                activeOpacity={0.8}
              >
                <Ionicons name="albums-outline" size={14} color="#8E8E93" />
                <Text
                  style={[styles.tcgInput, { flex: 1, color: selectedSet ? '#1C1C1E' : '#C7C7CC' }]}
                  numberOfLines={1}
                >
                  {selectedSet ? selectedSet.name : 'Toutes les extensions'}
                </Text>
                {selectedSet ? (
                  <TouchableOpacity
                    onPress={() => setSelectedSet(null)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="close-circle" size={16} color="#C7C7CC" />
                  </TouchableOpacity>
                ) : (
                  <Ionicons name="chevron-down" size={14} color="#C7C7CC" />
                )}
              </TouchableOpacity>
              <View style={[styles.tcgField, styles.tcgFieldSmall]}>
                <Ionicons name="pricetag-outline" size={14} color="#8E8E93" />
                <TextInput
                  style={styles.tcgInput}
                  placeholder="N° carte"
                  placeholderTextColor="#C7C7CC"
                  value={cardNumber}
                  onChangeText={setCardNumber}
                  onSubmitEditing={handleSubmit}
                  returnKeyType="search"
                  autoCorrect={false}
                />
              </View>
            </View>
            {/* Row 2: price range */}
            <View style={styles.tcgRow}>
              <View style={styles.tcgField}>
                <Text style={styles.tcgRangeLabel}>Min</Text>
                <TextInput
                  style={styles.tcgInput}
                  placeholder="0"
                  placeholderTextColor="#C7C7CC"
                  value={priceMin}
                  onChangeText={setPriceMin}
                  keyboardType="numeric"
                  returnKeyType="done"
                />
                <Text style={styles.tcgCurrency}>€/$</Text>
              </View>
              <View style={styles.tcgField}>
                <Text style={styles.tcgRangeLabel}>Max</Text>
                <TextInput
                  style={styles.tcgInput}
                  placeholder="—"
                  placeholderTextColor="#C7C7CC"
                  value={priceMax}
                  onChangeText={setPriceMax}
                  keyboardType="numeric"
                  returnKeyType="done"
                />
                <Text style={styles.tcgCurrency}>€/$</Text>
              </View>
            </View>
          </View>
        )}

        {/* Vinyl advanced search — artist and release year */}
        {activeCategoryId === 'vinyl' && (
          <View style={[styles.tcgRow, { marginTop: 8 }]}>
            <View style={[styles.tcgField, { flex: 1 }]}>
              <Ionicons name="person-outline" size={14} color="#8E8E93" />
              <TextInput
                style={styles.tcgInput}
                placeholder="Artiste…"
                placeholderTextColor="#C7C7CC"
                value={vinylArtist}
                onChangeText={setVinylArtist}
                onSubmitEditing={handleSubmit}
                returnKeyType="search"
                autoCorrect={false}
              />
              {vinylArtist.length > 0 && (
                <TouchableOpacity onPress={() => setVinylArtist('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Ionicons name="close-circle" size={14} color="#C7C7CC" />
                </TouchableOpacity>
              )}
            </View>
            <View style={[styles.tcgField, styles.tcgFieldSmall]}>
              <Ionicons name="calendar-outline" size={14} color="#8E8E93" />
              <TextInput
                style={styles.tcgInput}
                placeholder="Année"
                placeholderTextColor="#C7C7CC"
                value={vinylYear}
                onChangeText={setVinylYear}
                onSubmitEditing={handleSubmit}
                keyboardType="numeric"
                maxLength={4}
                returnKeyType="search"
              />
            </View>
          </View>
        )}

        {suggestions.length > 0 && (
          <View style={styles.dropdown}>
            {suggestions.map((s, i) => (
              <TouchableOpacity
                key={s}
                style={[styles.suggestionRow, i < suggestions.length - 1 && styles.suggestionDivider]}
                onPress={() => handleSuggestionPress(s)}
                activeOpacity={0.7}
              >
                <Ionicons name="search-outline" size={14} color="#C7C7CC" />
                <Text style={styles.suggestionText} numberOfLines={1}>{s}</Text>
                <Ionicons name="arrow-up-outline" size={14} color="#C7C7CC" />
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      {!searched ? (
        <FlatList
          key="categories"
          data={CATEGORIES}
          keyExtractor={c => c.id}
          numColumns={3}
          ListHeaderComponent={<Text style={styles.browseLabel}>Parcourir par catégorie</Text>}
          renderItem={({ item, index }) => (
            <CategoryCard
              category={item}
              onPress={() => handleCategoryPress(item.id, item.keywords, item.label)}
              index={index}
            />
          )}
          contentContainerStyle={styles.catGrid}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        />
      ) : (
        <FlatList
          key="results"
          data={displayResults}
          keyExtractor={item => item.id}
          ListHeaderComponent={<ResultsHeader />}
          ListEmptyComponent={
            loading ? null : (
              <View style={styles.emptyResults}>
                <Ionicons name="search-outline" size={38} color="#C7C7CC" />
                <Text style={styles.emptyTitle}>
                  {isBackendConfigured() ? 'Aucun résultat' : 'Backend non configuré'}
                </Text>
                <Text style={styles.emptySubText}>
                  {isBackendConfigured()
                    ? 'Essaie d\'autres mots clés ou filtres'
                    : 'Ajoute les clés Supabase dans .env'}
                </Text>
              </View>
            )
          }
          ListFooterComponent={
            loading ? (
              <View style={styles.skeletonWrap}>
                {[1, 2, 3].map(i => <SkeletonListingCard key={i} />)}
              </View>
            ) : (
              <>
                {/* Pagination bar */}
                {totalPages > 1 && (
                  <View style={styles.pagination}>
                    <TouchableOpacity
                      style={[styles.pageBtn, displayPage <= 1 && styles.pageBtnDisabled]}
                      onPress={() => setDisplayPage(p => Math.max(1, p - 1))}
                      disabled={displayPage <= 1}
                    >
                      <Ionicons name="chevron-back" size={18} color={displayPage <= 1 ? '#C7C7CC' : '#1C1C1E'} />
                    </TouchableOpacity>
                    <View style={styles.pageCenter}>
                      <Text style={styles.pageText}>
                        {(displayPage - 1) * PAGE_SIZE + 1}–{Math.min(displayPage * PAGE_SIZE, sortedResults.length)}{' '}
                        sur {sortedResults.length}
                      </Text>
                      <Text style={styles.pageNum}>Page {displayPage} / {totalPages}</Text>
                    </View>
                    <TouchableOpacity
                      style={[styles.pageBtn, displayPage >= totalPages && styles.pageBtnDisabled]}
                      onPress={() => setDisplayPage(p => Math.min(totalPages, p + 1))}
                      disabled={displayPage >= totalPages}
                    >
                      <Ionicons name="chevron-forward" size={18} color={displayPage >= totalPages ? '#C7C7CC' : '#1C1C1E'} />
                    </TouchableOpacity>
                  </View>
                )}
                {/* Load more Pokémon cards (trading-cards category only) */}
                {hasMorePokemon && (
                  <TouchableOpacity
                    style={styles.loadMoreBtn}
                    onPress={loadMorePokemon}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="add-circle-outline" size={17} color="#0891B2" />
                    <Text style={styles.loadMoreText}>
                      Plus de cartes Pokémon ({pokemonLoadedCount} / {pokemonTotalCount})
                    </Text>
                  </TouchableOpacity>
                )}
                {/* Load more server results (eBay + Discogs, all categories except trading-cards) */}
                {hasMoreResults && (
                  <TouchableOpacity
                    style={[styles.loadMoreBtn, { backgroundColor: '#F0FDF4' }]}
                    onPress={loadMoreResults}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="add-circle-outline" size={17} color="#16A34A" />
                    <Text style={[styles.loadMoreText, { color: '#16A34A' }]}>
                      Charger plus ({nonPokemonCount.toLocaleString('fr-FR')} / {serverTotal?.toLocaleString('fr-FR')})
                    </Text>
                  </TouchableOpacity>
                )}
                <PlatformLinksFooter />
              </>
            )
          }
          renderItem={({ item, index }) => (
            <Animated.View
              entering={FadeInDown.delay(Math.min(index, 7) * 55)
                .springify()
                .damping(18)}
            >
              <ListingCard
                item={item}
                onAdd={() => { setSelectedItem(item); setShowAddModal(true) }}
              />
            </Animated.View>
          )}
          contentContainerStyle={styles.resultList}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        />
      )}

      <PokemonSetPicker
        visible={showSetPicker}
        selectedId={selectedSet?.id}
        onSelect={set => setSelectedSet(set)}
        onClose={() => setShowSetPicker(false)}
      />

      <AddToWishlistModal
        visible={showAddModal}
        item={selectedItem as any}
        onClose={() => setShowAddModal(false)}
        onAdded={name => Alert.alert('Sauvegardé', `Ajouté à "${name}"`)}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F5F5F7' },
  searchOuter: {
    marginHorizontal: 16, marginTop: 12, marginBottom: 6, zIndex: 99, elevation: 10,
  },
  searchBarRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
  },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff',
    borderRadius: 14, paddingHorizontal: 14, paddingVertical: 11,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.07, shadowRadius: 4, elevation: 3,
  },
  scanIconBtn: {
    width: 46, height: 46, borderRadius: 14,
    backgroundColor: '#0891B2',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12, shadowRadius: 4, elevation: 3,
  },
  input: { flex: 1, fontSize: 15, color: '#1C1C1E' },
  goBtn: { backgroundColor: '#1C1C1E', borderRadius: 9, paddingHorizontal: 14, paddingVertical: 7 },
  goBtnText: { fontSize: 13, fontWeight: '700', color: '#fff' },
  dropdown: {
    position: 'absolute', top: 52, left: 0, right: 0,
    backgroundColor: '#fff', borderRadius: 14,
    shadowColor: '#000', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.13, shadowRadius: 16, elevation: 12, overflow: 'hidden', zIndex: 999,
  },
  suggestionRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: 16, paddingVertical: 13,
  },
  suggestionDivider: { borderBottomWidth: 1, borderBottomColor: '#F5F5F7' },
  suggestionText: { flex: 1, fontSize: 14, color: '#1C1C1E', fontWeight: '500' },
  // TCG advanced search (reused for vinyl artist/year row too)
  tcgAdvanced: { marginTop: 8, gap: 6 },
  tcgRow: { flexDirection: 'row', gap: 6 },
  tcgField: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 7,
    backgroundColor: '#fff', borderRadius: 10,
    paddingHorizontal: 11, paddingVertical: 9,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
  },
  tcgFieldSmall: { flex: 0.55 },
  tcgInput: { flex: 1, fontSize: 13, color: '#1C1C1E' },
  tcgRangeLabel: { fontSize: 11, fontWeight: '700', color: '#8E8E93', width: 24 },
  tcgCurrency: { fontSize: 12, fontWeight: '600', color: '#C7C7CC' },
  // Category grid
  browseLabel: {
    fontSize: 12, fontWeight: '700', color: '#8E8E93',
    textTransform: 'uppercase', letterSpacing: 0.6,
    marginLeft: 6, marginBottom: 4, marginTop: 2,
  },
  catGrid: { paddingHorizontal: 11, paddingBottom: 24 },
  // Stats bar
  statsBar: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', marginHorizontal: 16, marginVertical: 8,
    borderRadius: 12, paddingVertical: 10,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 3, elevation: 1,
  },
  statItem: { flex: 1, alignItems: 'center', gap: 2 },
  statDivider: { width: 1, height: 28, backgroundColor: '#F5F5F7' },
  statLabel: { fontSize: 10, fontWeight: '600', color: '#C7C7CC', textTransform: 'uppercase' },
  statValue: { fontSize: 14, fontWeight: '800', color: '#1C1C1E' },
  statAvg: { color: '#3B82F6' },
  configNote: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#FFF9EB', borderRadius: 10, padding: 11,
    marginHorizontal: 16, marginBottom: 8,
  },
  configNoteText: { flex: 1, fontSize: 12, color: '#8E8E93', fontWeight: '500' },
  // Sort chips
  sortRow: {
    flexDirection: 'row', gap: 6, paddingHorizontal: 16, marginBottom: 6, flexWrap: 'wrap',
  },
  sortChip: {
    paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 20, backgroundColor: '#fff',
    borderWidth: 1.5, borderColor: '#E5E5EA',
  },
  sortChipActive: { backgroundColor: '#1C1C1E', borderColor: '#1C1C1E' },
  sortChipText: { fontSize: 12, fontWeight: '600', color: '#8E8E93' },
  sortChipTextActive: { color: '#fff' },
  // Results count
  resultsCountRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, marginBottom: 6, gap: 4, flexWrap: 'wrap',
  },
  resultsLabel: { fontSize: 11, fontWeight: '700', color: '#8E8E93', textTransform: 'uppercase', letterSpacing: 0.6 },
  moreHint: { fontSize: 11, color: '#0891B2', fontWeight: '600' },
  // Results list
  resultList: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 24 },
  skeletonWrap: { paddingTop: 4 },
  emptyResults: {
    alignItems: 'center', paddingVertical: 48, paddingHorizontal: 32, gap: 10,
  },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: '#1C1C1E', textAlign: 'center' },
  emptySubText: { fontSize: 13, color: '#8E8E93', textAlign: 'center', lineHeight: 18 },
  // Pagination
  pagination: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', borderRadius: 12, marginBottom: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 3, elevation: 1,
  },
  pageBtn: { padding: 14 },
  pageBtnDisabled: { opacity: 0.3 },
  pageCenter: { flex: 1, alignItems: 'center', gap: 2 },
  pageText: { fontSize: 13, fontWeight: '700', color: '#1C1C1E' },
  pageNum: { fontSize: 10, color: '#8E8E93', fontWeight: '500' },
  // Load more
  loadMoreBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: '#EFF6FF', borderRadius: 12,
    paddingVertical: 13, marginBottom: 12,
  },
  loadMoreText: { fontSize: 13, fontWeight: '600', color: '#0891B2' },
  // Platform footer
  platformFooter: { paddingHorizontal: 0, paddingTop: 20, paddingBottom: 8, gap: 8 },
  platformFooterLabel: {
    fontSize: 11, fontWeight: '700', color: '#8E8E93',
    textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 4,
  },
  platformRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#fff', borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 13, borderLeftWidth: 4,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
  },
  platformDot: { width: 8, height: 8, borderRadius: 4 },
  platformName: { fontSize: 14, fontWeight: '700', color: '#1C1C1E', width: 100 },
  platformHint: { flex: 1, fontSize: 12, color: '#8E8E93', fontWeight: '500' },
})
