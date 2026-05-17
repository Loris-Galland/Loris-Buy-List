/*
 * Card scanner screen — identifies Pokémon cards and displays market prices.
 *
 * Flow:
 *   1. Camera live view so the user can see their physical card while typing.
 *   2. Text search by card name (or collector number like "025/102").
 *   3. Results show each variant (Normal / Holo / Reverse Holo / 1st Ed.)
 *      with TCGPlayer market price AND CardMarket trend price.
 *   4. Tap "Ajouter" to save the card to a wishlist.
 */

import { useCallback, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Linking,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { CameraView, useCameraPermissions } from 'expo-camera'

import { searchPokemonCards } from '@/services/api'
import { PokemonCard, VARIANT_LABELS, TcgPlayerPrices } from '@/types/pokemon'
import { UnifiedListing } from '@/types/listings'
import AddToWishlistModal from '@/components/AddToWishlistModal'

// Variants ordered by value
const VARIANT_ORDER: (keyof TcgPlayerPrices)[] = [
  'firstEditionHolofoil',
  'firstEditionNormal',
  'holofoil',
  'reverseHolofoil',
  'normal',
]

function formatEur(n: number) {
  return n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2 })
}

function formatUsd(n: number) {
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })
}

interface PriceRowProps {
  label: string
  market?: number
  low?: number
  currency?: 'EUR' | 'USD'
}

function PriceRow({ label, market, low, currency = 'USD' }: PriceRowProps) {
  const fmt = currency === 'EUR' ? formatEur : formatUsd
  if (!market && !low) return null
  return (
    <View style={styles.priceRow}>
      <View style={styles.variantBadge}>
        <Text style={styles.variantLabel}>{label}</Text>
      </View>
      {market ? (
        <Text style={styles.marketPrice}>{fmt(market)}</Text>
      ) : null}
      {low ? (
        <Text style={styles.lowPrice}>dès {fmt(low)}</Text>
      ) : null}
    </View>
  )
}

interface CardResultProps {
  card: PokemonCard
  onAdd: (card: PokemonCard, variant: string, price?: number) => void
}

function CardResult({ card, onAdd }: CardResultProps) {
  const [expanded, setExpanded] = useState(false)

  const tcg = card.tcgplayer?.prices
  const cm  = card.cardmarket?.prices

  // Find the best available market price for the primary display
  const bestMarket =
    tcg?.holofoil?.market ??
    tcg?.firstEditionHolofoil?.market ??
    tcg?.normal?.market ??
    cm?.trendPrice

  const hasAnyPrice = !!bestMarket || !!cm?.lowPrice

  return (
    <View style={styles.cardResult}>
      <TouchableOpacity style={styles.cardHeader} onPress={() => setExpanded(e => !e)} activeOpacity={0.8}>
        <Image source={{ uri: card.images.small }} style={styles.cardImage} resizeMode="contain" />
        <View style={styles.cardMeta}>
          <Text style={styles.cardName} numberOfLines={1}>{card.name}</Text>
          <Text style={styles.cardSet} numberOfLines={1}>{card.set.series} · {card.set.name}</Text>
          <Text style={styles.cardSub} numberOfLines={1}>
            #{card.number} · {card.rarity ?? 'Commune'}
          </Text>
          {hasAnyPrice ? (
            <Text style={styles.cardBestPrice}>
              {bestMarket ? formatUsd(bestMarket) : cm?.lowPrice ? formatEur(cm.lowPrice) : '—'}
            </Text>
          ) : (
            <Text style={styles.noPrice}>Prix N/D</Text>
          )}
        </View>
        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={18}
          color="#C7C7CC"
        />
      </TouchableOpacity>

      {expanded && (
        <View style={styles.expandedBody}>
          {/* TCGPlayer prices */}
          {tcg && Object.keys(tcg).length > 0 && (
            <View style={styles.priceSection}>
              <Text style={styles.priceSectionTitle}>TCGPlayer (USD)</Text>
              {VARIANT_ORDER.map(key =>
                tcg[key] ? (
                  <PriceRow
                    key={key}
                    label={VARIANT_LABELS[key]}
                    market={tcg[key]!.market}
                    low={tcg[key]!.low}
                    currency="USD"
                  />
                ) : null
              )}
            </View>
          )}

          {/* CardMarket prices */}
          {cm && (cm.trendPrice || cm.averageSellPrice || cm.lowPrice) && (
            <View style={styles.priceSection}>
              <Text style={styles.priceSectionTitle}>CardMarket (EUR)</Text>
              {cm.trendPrice ? (
                <PriceRow label="Trend" market={cm.trendPrice} currency="EUR" />
              ) : null}
              {cm.averageSellPrice ? (
                <PriceRow label="Moyenne vente" market={cm.averageSellPrice} currency="EUR" />
              ) : null}
              {cm.lowPrice ? (
                <PriceRow label="Prix bas" low={cm.lowPrice} currency="EUR" />
              ) : null}
              {cm.reverseHoloTrend ? (
                <PriceRow label="Reverse Holo" market={cm.reverseHoloTrend} currency="EUR" />
              ) : null}
            </View>
          )}

          {/* Action buttons */}
          <View style={styles.cardActions}>
            {card.tcgplayer?.url ? (
              <TouchableOpacity
                style={styles.linkBtn}
                onPress={() => Linking.openURL(card.tcgplayer!.url)}
              >
                <Text style={styles.linkBtnText}>TCGPlayer</Text>
                <Ionicons name="open-outline" size={13} color="#3B82F6" />
              </TouchableOpacity>
            ) : null}
            {card.cardmarket?.url ? (
              <TouchableOpacity
                style={styles.linkBtn}
                onPress={() => Linking.openURL(card.cardmarket!.url)}
              >
                <Text style={styles.linkBtnText}>CardMarket</Text>
                <Ionicons name="open-outline" size={13} color="#003B6B" />
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => onAdd(card, 'holofoil', tcg?.holofoil?.market ?? tcg?.normal?.market)}
            >
              <Ionicons name="bookmark-outline" size={14} color="#fff" />
              <Text style={styles.addBtnText}>Sauver</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  )
}

export default function CardScannerScreen() {
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const [permission, requestPermission] = useCameraPermissions()
  const [query, setQuery] = useState('')
  const [cards, setCards] = useState<PokemonCard[]>([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [selectedListing, setSelectedListing] = useState<UnifiedListing | null>(null)
  const [showAdd, setShowAdd] = useState(false)
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null)

  const runSearch = useCallback(async (q: string) => {
    if (!q.trim()) { setCards([]); setSearched(false); return }
    setLoading(true)
    setSearched(true)
    try {
      // Detect if input looks like a collector number (e.g. "025/102" or "25")
      const isNumber = /^\d+(?:\/\d+)?$/.test(q.trim())
      const { cards: results } = isNumber
        ? await searchPokemonCards('', q.trim())
        : await searchPokemonCards(q.trim())
      setCards(results)
    } catch {
      setCards([])
    } finally {
      setLoading(false)
    }
  }, [])

  const handleChange = (text: string) => {
    setQuery(text)
    if (debounce.current) clearTimeout(debounce.current)
    debounce.current = setTimeout(() => runSearch(text), 500)
  }

  const handleAdd = (card: PokemonCard, variant: string, price?: number) => {
    const variantLabel = variant !== 'normal' ? ` (${VARIANT_LABELS[variant as keyof TcgPlayerPrices] ?? variant})` : ''
    const listing: UnifiedListing = {
      id: `pokemontcg:${card.id}`,
      platform: 'pokemontcg',
      externalId: card.id,
      title: `${card.name}${variantLabel}`,
      price,
      currency: 'USD',
      imageUrl: card.images.small,
      url: card.tcgplayer?.url ?? card.cardmarket?.url ?? `https://www.tcgplayer.com/search/pokemon/product?q=${encodeURIComponent(card.name)}`,
      description: `${card.set.series} · ${card.set.name} · #${card.number} · ${card.rarity ?? ''}`,
    }
    setSelectedListing(listing)
    setShowAdd(true)
  }

  const cameraReady = permission?.granted

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="arrow-back" size={22} color="#1C1C1E" />
        </TouchableOpacity>
        <Text style={styles.title}>Scanner une carte</Text>
        <View style={{ width: 22 }} />
      </View>

      {/* Camera viewfinder */}
      <View style={styles.cameraWrap}>
        {cameraReady ? (
          <CameraView style={styles.camera} facing="back" />
        ) : (
          <TouchableOpacity style={styles.cameraPlaceholder} onPress={requestPermission} activeOpacity={0.8}>
            <Ionicons name="camera-outline" size={44} color="#C7C7CC" />
            <Text style={styles.cameraHint}>Autoriser la caméra</Text>
            <Text style={styles.cameraSubHint}>pour voir ta carte pendant la recherche</Text>
          </TouchableOpacity>
        )}
        <View style={styles.cameraOverlay}>
          <View style={styles.cameraFrame} />
        </View>
      </View>

      {/* Search bar */}
      <View style={styles.searchWrap}>
        <Ionicons name="search" size={17} color="#8E8E93" />
        <TextInput
          style={styles.searchInput}
          placeholder="Nom de la carte ou numéro (ex: 025/102)…"
          placeholderTextColor="#C7C7CC"
          value={query}
          onChangeText={handleChange}
          autoCorrect={false}
          autoCapitalize="words"
          returnKeyType="search"
          onSubmitEditing={() => {
            if (debounce.current) clearTimeout(debounce.current)
            runSearch(query)
          }}
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => { setQuery(''); setCards([]); setSearched(false) }}>
            <Ionicons name="close-circle" size={17} color="#C7C7CC" />
          </TouchableOpacity>
        )}
      </View>

      {/* Results */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#1C1C1E" />
          <Text style={styles.loadingText}>Recherche…</Text>
        </View>
      ) : searched && cards.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="search-outline" size={38} color="#C7C7CC" />
          <Text style={styles.emptyText}>Aucune carte trouvée</Text>
          <Text style={styles.emptySubText}>Vérifie l'orthographe ou essaie le numéro</Text>
        </View>
      ) : (
        <FlatList
          data={cards}
          keyExtractor={c => c.id}
          renderItem={({ item }) => (
            <CardResult card={item} onAdd={handleAdd} />
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            cards.length > 0 ? (
              <Text style={styles.resultsLabel}>{cards.length} carte{cards.length > 1 ? 's' : ''} trouvée{cards.length > 1 ? 's' : ''}</Text>
            ) : null
          }
        />
      )}

      <AddToWishlistModal
        visible={showAdd}
        item={selectedListing}
        onClose={() => setShowAdd(false)}
        onAdded={(name) => Alert.alert('Sauvegardé', `Carte ajoutée à "${name}"`)}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F5F5F7' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
  title: { fontSize: 17, fontWeight: '700', color: '#1C1C1E' },

  cameraWrap: {
    marginHorizontal: 16,
    height: 200,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#1C1C1E',
    position: 'relative',
  },
  camera: { flex: 1 },
  cameraPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#E5E5EA',
  },
  cameraHint: { fontSize: 15, fontWeight: '700', color: '#1C1C1E' },
  cameraSubHint: { fontSize: 12, color: '#8E8E93', fontWeight: '500' },
  cameraOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
  },
  cameraFrame: {
    width: 140,
    height: 100,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.6)',
    borderRadius: 8,
  },

  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginVertical: 10,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.07,
    shadowRadius: 4,
    elevation: 2,
  },
  searchInput: { flex: 1, fontSize: 15, color: '#1C1C1E' },

  list: { paddingHorizontal: 16, paddingBottom: 32 },
  resultsLabel: {
    fontSize: 11, fontWeight: '700', color: '#8E8E93',
    textTransform: 'uppercase', letterSpacing: 0.6,
    marginBottom: 8,
  },

  cardResult: {
    backgroundColor: '#fff',
    borderRadius: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 12,
  },
  cardImage: { width: 56, height: 78, borderRadius: 4 },
  cardMeta: { flex: 1, gap: 2 },
  cardName: { fontSize: 15, fontWeight: '700', color: '#1C1C1E' },
  cardSet: { fontSize: 11, color: '#8E8E93', fontWeight: '500' },
  cardSub: { fontSize: 11, color: '#C7C7CC', fontWeight: '500' },
  cardBestPrice: { fontSize: 16, fontWeight: '800', color: '#1C1C1E', marginTop: 4 },
  noPrice: { fontSize: 12, color: '#C7C7CC', fontStyle: 'italic', marginTop: 4 },

  expandedBody: {
    borderTopWidth: 1,
    borderTopColor: '#F5F5F7',
    padding: 12,
    gap: 12,
  },
  priceSection: { gap: 6 },
  priceSectionTitle: {
    fontSize: 10, fontWeight: '700', color: '#8E8E93',
    textTransform: 'uppercase', letterSpacing: 0.6,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  variantBadge: {
    backgroundColor: '#F5F5F7',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    minWidth: 100,
  },
  variantLabel: { fontSize: 12, fontWeight: '600', color: '#1C1C1E' },
  marketPrice: { fontSize: 14, fontWeight: '800', color: '#1C1C1E' },
  lowPrice: { fontSize: 12, color: '#8E8E93', fontWeight: '500' },

  cardActions: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    backgroundColor: '#fff',
  },
  linkBtnText: { fontSize: 12, fontWeight: '600', color: '#1C1C1E' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#1C1C1E',
    marginLeft: 'auto',
  },
  addBtnText: { fontSize: 13, fontWeight: '700', color: '#fff' },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingTop: 40 },
  loadingText: { fontSize: 14, color: '#8E8E93', fontWeight: '500' },
  emptyText: { fontSize: 16, fontWeight: '700', color: '#1C1C1E' },
  emptySubText: { fontSize: 13, color: '#8E8E93', textAlign: 'center' },
})
