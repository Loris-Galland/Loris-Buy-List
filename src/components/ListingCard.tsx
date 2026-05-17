/*
 * Search result card for a UnifiedListing in the Discover tab.
 *
 * Adapts its display per source platform:
 *   eBay       — price, condition, seller/location, "Voir" + "Sauver" actions
 *   Discogs    — format, year, label, listing count
 *   IGDB       — star rating, shows "Base de données" instead of price
 *   Vinted     — price, condition, location
 *   Pokémon TCG — portrait card image, expandable TCGPlayer + CardMarket price breakdown
 */

import { useEffect, useState } from 'react'
import {
  Image,
  Linking,
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native'
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated'
import { Ionicons } from '@expo/vector-icons'
import { UnifiedListing } from '@/types/listings'

function SpringBtn({
  style,
  wrapperStyle,
  onPress,
  children,
}: {
  style?: StyleProp<ViewStyle>
  wrapperStyle?: StyleProp<ViewStyle>
  onPress: () => void
  children: React.ReactNode
}) {
  const s = useSharedValue(1)
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }))
  useEffect(() => { return () => { cancelAnimation(s) } }, [s])
  return (
    <Animated.View style={[{ flex: 1 }, wrapperStyle, animStyle]}>
      <TouchableOpacity
        style={style}
        onPress={onPress}
        onPressIn={() => { s.value = withSpring(0.93, { damping: 13, stiffness: 450 }) }}
        onPressOut={() => { s.value = withSpring(1, { damping: 11, stiffness: 200 }) }}
        activeOpacity={1}
      >
        {children}
      </TouchableOpacity>
    </Animated.View>
  )
}

const PLATFORM_META: Record<string, { label: string; color: string }> = {
  ebay:       { label: 'eBay',        color: '#E53238' },
  discogs:    { label: 'Discogs',     color: '#333' },
  vinted:     { label: 'Vinted',      color: '#09B1BA' },
  igdb:       { label: 'IGDB',        color: '#9146FF' },
  pokemontcg: { label: 'Pokémon TCG', color: '#DC2626' },
}

const PLATFORM_ICON: Record<string, string> = {
  discogs:    'musical-notes',
  igdb:       'game-controller',
  pokemontcg: 'layers',
}

const VARIANT_LABELS: Record<string, string> = {
  normal:               'Normal',
  holofoil:             'Holo',
  reverseHolofoil:      'Rev. Holo',
  firstEditionHolofoil: '1ère éd. Holo',
  firstEditionNormal:   '1ère éd.',
}

interface Props {
  item: UnifiedListing
  onAdd: () => void
}

// ─── Pokémon TCG card — portrait layout + expandable price breakdown ───────────
function PokemonListingCard({ item, onAdd }: Props) {
  const [expanded, setExpanded] = useState(false)

  const tcgplayer = item.meta?.tcgplayer as any
  const cardmarket = item.meta?.cardmarket as any
  const tcgPrices: Record<string, any> = tcgplayer?.prices ?? {}
  const cmPrices: Record<string, any> = cardmarket?.prices ?? {}

  const tcgVariants = Object.entries(tcgPrices)
    .filter(([, v]) => (v as any)?.market != null)
    .map(([key, v]) => ({
      label: VARIANT_LABELS[key] ?? key,
      market: (v as any).market as number,
      low: (v as any).low as number | undefined,
    }))

  const hasCMPrices = cmPrices.trendPrice != null || cmPrices.averageSellPrice != null || cmPrices.lowPrice != null
  const hasExpandable = tcgVariants.length > 0 || hasCMPrices

  const fmtUSD = (n: number) =>
    n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })
  const fmtEUR = (n: number) =>
    n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2 })
  const fmtPrice = (n: number, cur: string) => cur === 'USD' ? fmtUSD(n) : fmtEUR(n)

  return (
    <View style={pkStyles.card}>
      {/* Top row: portrait image + card info */}
      <View style={pkStyles.topRow}>
        <View style={pkStyles.imageWrap}>
          {item.imageUrl ? (
            <Image source={{ uri: item.imageUrl }} style={pkStyles.image} resizeMode="contain" />
          ) : (
            <View style={pkStyles.imagePlaceholder}>
              <Ionicons name="layers" size={28} color="#C7C7CC" />
            </View>
          )}
        </View>

        <View style={pkStyles.infoCol}>
          <View style={pkStyles.badgeRow}>
            <View style={pkStyles.badge}>
              <Text style={pkStyles.badgeText}>Pokémon TCG</Text>
            </View>
          </View>
          <Text style={pkStyles.title} numberOfLines={2}>{item.title}</Text>
          {item.subtitle ? (
            <Text style={pkStyles.subtitle} numberOfLines={3}>{item.subtitle}</Text>
          ) : null}
          {item.price !== undefined ? (
            <View style={pkStyles.priceBlock}>
              <Text style={pkStyles.priceLabel}>marché</Text>
              <Text style={pkStyles.price}>
                {fmtPrice(item.price, item.currency)}
              </Text>
            </View>
          ) : (
            <Text style={pkStyles.priceNA}>Prix N/D</Text>
          )}
        </View>
      </View>

      {/* Expandable price breakdown toggle */}
      {hasExpandable && (
        <TouchableOpacity
          style={pkStyles.expandRow}
          onPress={() => setExpanded(e => !e)}
          activeOpacity={0.7}
        >
          <Text style={pkStyles.expandLabel}>Détail des prix</Text>
          <Ionicons
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={16}
            color="#8E8E93"
          />
        </TouchableOpacity>
      )}

      {/* Price breakdown */}
      {expanded && (
        <View style={pkStyles.breakdown}>
          {tcgVariants.length > 0 && (
            <View style={pkStyles.section}>
              <Text style={pkStyles.sectionTitle}>TCGPlayer</Text>
              {tcgVariants.map(v => (
                <View key={v.label} style={pkStyles.variantRow}>
                  <Text style={pkStyles.variantLabel}>{v.label}</Text>
                  <View style={pkStyles.variantPrices}>
                    {v.low !== undefined && (
                      <Text style={pkStyles.variantLow}>dès {fmtUSD(v.low)}</Text>
                    )}
                    <Text style={pkStyles.variantMarket}>{fmtUSD(v.market)}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}
          {hasCMPrices && (
            <View style={pkStyles.section}>
              <Text style={pkStyles.sectionTitle}>CardMarket</Text>
              {cmPrices.trendPrice != null && (
                <View style={pkStyles.variantRow}>
                  <Text style={pkStyles.variantLabel}>Tendance</Text>
                  <Text style={pkStyles.variantMarket}>{fmtEUR(cmPrices.trendPrice)}</Text>
                </View>
              )}
              {cmPrices.averageSellPrice != null && (
                <View style={pkStyles.variantRow}>
                  <Text style={pkStyles.variantLabel}>Vente moy.</Text>
                  <Text style={pkStyles.variantMarket}>{fmtEUR(cmPrices.averageSellPrice)}</Text>
                </View>
              )}
              {cmPrices.lowPrice != null && (
                <View style={pkStyles.variantRow}>
                  <Text style={pkStyles.variantLabel}>Prix bas</Text>
                  <Text style={pkStyles.variantMarket}>{fmtEUR(cmPrices.lowPrice)}</Text>
                </View>
              )}
            </View>
          )}
        </View>
      )}

      {/* Actions */}
      <View style={pkStyles.actionsRow}>
        {tcgplayer?.url ? (
          <SpringBtn
            wrapperStyle={pkStyles.platformBtnWrap}
            style={pkStyles.platformBtn}
            onPress={() => Linking.openURL(tcgplayer.url)}
          >
            <Text style={pkStyles.platformBtnText}>TCGPlayer</Text>
            <Ionicons name="open-outline" size={13} color="#3B82F6" />
          </SpringBtn>
        ) : null}
        {cardmarket?.url ? (
          <SpringBtn
            wrapperStyle={pkStyles.platformBtnWrap}
            style={pkStyles.platformBtn}
            onPress={() => Linking.openURL(cardmarket.url)}
          >
            <Text style={pkStyles.platformBtnText}>CardMarket</Text>
            <Ionicons name="open-outline" size={13} color="#003B6B" />
          </SpringBtn>
        ) : null}
        <SpringBtn style={styles.addBtn} onPress={onAdd}>
          <Ionicons name="bookmark-outline" size={14} color="#fff" />
          <Text style={styles.addBtnText}>Sauver</Text>
        </SpringBtn>
      </View>
    </View>
  )
}

// ─── Generic listing card (eBay / Discogs / IGDB / Vinted) ────────────────────
export default function ListingCard({ item, onAdd }: Props) {
  if (item.platform === 'pokemontcg') {
    return <PokemonListingCard item={item} onAdd={onAdd} />
  }

  const meta = PLATFORM_META[item.platform] ?? { label: item.platform, color: '#8E8E93' }
  const hasPrice = item.price !== undefined
  const priceUp = item.priceChangePct !== undefined && item.priceChangePct > 0
  const priceDown = item.priceChangePct !== undefined && item.priceChangePct < 0
  const isIGDB = item.platform === 'igdb'

  const formatPrice = (p: number) =>
    p.toLocaleString('fr-FR', { style: 'currency', currency: item.currency || 'EUR', maximumFractionDigits: 2 })

  const igdbRating = typeof item.meta?.rating === 'number' ? item.meta.rating : undefined
  const metaFormat = typeof item.meta?.format === 'string' ? item.meta.format : undefined
  const metaYear = typeof item.meta?.year === 'number' ? item.meta.year : undefined
  const metaLabel = typeof item.meta?.label === 'string' ? item.meta.label : undefined
  const metaNumForSale = typeof item.meta?.numForSale === 'number' ? item.meta.numForSale : undefined

  return (
    <View style={styles.card}>
      <View style={styles.imageWrap}>
        {item.imageUrl ? (
          <Image source={{ uri: item.imageUrl }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Ionicons
              name={(PLATFORM_ICON[item.platform] ?? 'bag') as any}
              size={32}
              color="#C7C7CC"
            />
          </View>
        )}
        <View style={[styles.platformBadge, { backgroundColor: meta.color }]}>
          <Text style={styles.platformBadgeText}>{meta.label}</Text>
        </View>
        {priceDown && item.priceChangePct !== undefined && (
          <View style={styles.dealBadge}>
            <Ionicons name="trending-down" size={11} color="#fff" />
            <Text style={styles.dealBadgeText}>{Math.abs(item.priceChangePct)}%</Text>
          </View>
        )}
        {priceUp && item.priceChangePct !== undefined && (
          <View style={[styles.dealBadge, { backgroundColor: '#EF4444' }]}>
            <Ionicons name="trending-up" size={11} color="#fff" />
            <Text style={styles.dealBadgeText}>+{item.priceChangePct}%</Text>
          </View>
        )}
      </View>

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>{item.title}</Text>

        {item.subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1}>{item.subtitle}</Text>
        ) : null}

        {(metaFormat || metaYear || metaLabel) ? (
          <Text style={styles.metaLine} numberOfLines={1}>
            {[metaFormat, metaLabel, metaYear].filter(Boolean).join(' · ')}
          </Text>
        ) : null}

        {isIGDB && igdbRating !== undefined ? (
          <View style={styles.ratingRow}>
            <Ionicons name="star" size={11} color="#EAB308" />
            <Text style={styles.ratingText}>{igdbRating}/100</Text>
          </View>
        ) : null}

        {metaNumForSale !== undefined ? (
          <Text style={styles.metaLine}>{metaNumForSale} annonce{metaNumForSale !== 1 ? 's' : ''}</Text>
        ) : null}

        <View style={styles.priceRow}>
          {hasPrice ? (
            <Text style={styles.price}>{formatPrice(item.price!)}</Text>
          ) : isIGDB ? (
            <Text style={styles.priceNA}>Base de données</Text>
          ) : item.platform === 'discogs' ? (
            <Text style={styles.priceNA}>Pas en vente</Text>
          ) : (
            <Text style={styles.priceNA}>Prix N/D</Text>
          )}
          {item.condition ? (
            <View style={styles.conditionBadge}>
              <Text style={styles.conditionText} numberOfLines={1}>{item.condition}</Text>
            </View>
          ) : null}
        </View>

        {(item.seller?.name || item.location) ? (
          <Text style={styles.sellerLine} numberOfLines={1}>
            {[item.seller?.name, item.location].filter(Boolean).join(' · ')}
          </Text>
        ) : null}

        <View style={styles.actions}>
          <SpringBtn
            style={styles.openBtn}
            onPress={() => { if (item.url) Linking.openURL(item.url) }}
          >
            <Ionicons name="open-outline" size={14} color="#1C1C1E" />
            <Text style={styles.openBtnText}>Voir</Text>
          </SpringBtn>
          <SpringBtn style={styles.addBtn} onPress={onAdd}>
            <Ionicons name="bookmark-outline" size={14} color="#fff" />
            <Text style={styles.addBtnText}>Sauver</Text>
          </SpringBtn>
        </View>
      </View>
    </View>
  )
}

// ─── Shared action button styles ──────────────────────────────────────────────
const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 3,
    overflow: 'hidden',
  },
  imageWrap: {
    width: '100%',
    height: 160,
    backgroundColor: '#F5F5F7',
    position: 'relative',
  },
  image: { width: '100%', height: '100%' },
  imagePlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  platformBadge: {
    position: 'absolute', top: 8, left: 8,
    borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3,
  },
  platformBadgeText: { fontSize: 11, fontWeight: '700', color: '#fff', letterSpacing: 0.3 },
  dealBadge: {
    position: 'absolute', top: 8, right: 8,
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: '#22C55E', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3,
  },
  dealBadgeText: { fontSize: 11, fontWeight: '700', color: '#fff' },
  body: { padding: 12, gap: 4 },
  title: { fontSize: 14, fontWeight: '700', color: '#1C1C1E', lineHeight: 19 },
  subtitle: { fontSize: 12, color: '#8E8E93', fontWeight: '500' },
  metaLine: { fontSize: 11, color: '#8E8E93', fontWeight: '500' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  ratingText: { fontSize: 11, fontWeight: '600', color: '#8E8E93' },
  priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  price: { fontSize: 17, fontWeight: '800', color: '#1C1C1E' },
  priceNA: { fontSize: 12, fontWeight: '500', color: '#C7C7CC', fontStyle: 'italic' },
  conditionBadge: {
    backgroundColor: '#F5F5F7', borderRadius: 6,
    paddingHorizontal: 8, paddingVertical: 3, maxWidth: 110,
  },
  conditionText: { fontSize: 11, fontWeight: '600', color: '#8E8E93' },
  sellerLine: { fontSize: 11, color: '#C7C7CC', fontWeight: '500' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 8 },
  openBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5,
    borderWidth: 1.5, borderColor: '#E5E5EA', borderRadius: 9, paddingVertical: 8,
  },
  openBtnText: { fontSize: 13, fontWeight: '700', color: '#1C1C1E' },
  addBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5,
    backgroundColor: '#1C1C1E', borderRadius: 9, paddingVertical: 8,
  },
  addBtnText: { fontSize: 13, fontWeight: '700', color: '#fff' },
})

// ─── Pokémon TCG card styles ──────────────────────────────────────────────────
const pkStyles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 3,
    overflow: 'hidden',
  },
  topRow: {
    flexDirection: 'row',
    padding: 12,
    gap: 12,
  },
  imageWrap: {
    width: 88,
    height: 124,
    borderRadius: 7,
    overflow: 'hidden',
    backgroundColor: '#F5F5F7',
  },
  image: { width: '100%', height: '100%' },
  imagePlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  infoCol: { flex: 1, gap: 4 },
  badgeRow: { flexDirection: 'row', marginBottom: 2 },
  badge: {
    backgroundColor: '#DC2626',
    borderRadius: 5, paddingHorizontal: 7, paddingVertical: 2,
  },
  badgeText: { fontSize: 10, fontWeight: '700', color: '#fff', letterSpacing: 0.3 },
  title: { fontSize: 15, fontWeight: '700', color: '#1C1C1E', lineHeight: 19 },
  subtitle: { fontSize: 11, color: '#8E8E93', fontWeight: '500', lineHeight: 16 },
  priceBlock: { marginTop: 6 },
  priceLabel: { fontSize: 9, fontWeight: '600', color: '#C7C7CC', textTransform: 'uppercase', letterSpacing: 0.5 },
  price: { fontSize: 18, fontWeight: '800', color: '#1C1C1E' },
  priceNA: { fontSize: 12, color: '#C7C7CC', fontStyle: 'italic', marginTop: 6 },
  expandRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 12, paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#E5E5EA',
  },
  expandLabel: { fontSize: 12, fontWeight: '600', color: '#8E8E93' },
  breakdown: {
    paddingHorizontal: 12, paddingBottom: 12, gap: 12,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#F5F5F7',
    paddingTop: 10,
  },
  section: { gap: 5 },
  sectionTitle: {
    fontSize: 10, fontWeight: '700', color: '#C7C7CC',
    textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 2,
  },
  variantRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  variantLabel: { fontSize: 12, color: '#8E8E93', fontWeight: '500', flex: 1 },
  variantPrices: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  variantLow: { fontSize: 11, color: '#8E8E93' },
  variantMarket: { fontSize: 13, fontWeight: '700', color: '#1C1C1E' },
  actionsRow: {
    flexDirection: 'row', gap: 8, flexWrap: 'wrap',
    paddingHorizontal: 12, paddingBottom: 12, paddingTop: 4,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#E5E5EA',
  },
  platformBtnWrap: { flex: 0 },
  platformBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 8, borderWidth: 1, borderColor: '#E5E5EA', backgroundColor: '#fff',
  },
  platformBtnText: { fontSize: 12, fontWeight: '600', color: '#1C1C1E' },
})
