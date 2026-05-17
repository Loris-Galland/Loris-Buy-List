/*
 * Card for a raw EbayItemSummary (direct eBay API response shape).
 *
 * NOTE: Superseded by ListingCard which handles the normalised UnifiedListing
 * type returned by the Supabase search Edge Function. This component is kept
 * for potential re-use alongside services/ebay.ts (client-side direct API).
 */

import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EbayItemSummary } from '@/types';

interface Props {
  item: EbayItemSummary;
  onAdd: () => void;
}

// Picks the best available image URL from the eBay item summary
function getImage(item: EbayItemSummary): string | null {
  return item.thumbnailImages?.[0]?.imageUrl ?? item.image?.imageUrl ?? null;
}

// Formats the raw price value with a currency symbol
function formatPrice(item: EbayItemSummary): string | null {
  if (!item.price) return null;
  const val = parseFloat(item.price.value).toFixed(2);
  const sym = item.price.currency === 'USD' ? '$' : item.price.currency === 'EUR' ? '€' : item.price.currency + ' ';
  return `${sym}${val}`;
}

export default function SearchResultCard({ item, onAdd }: Props) {
  const imageUrl = getImage(item);
  const price = formatPrice(item);

  return (
    <View style={styles.card}>
      {imageUrl ? (
        <Image source={{ uri: imageUrl }} style={styles.image} resizeMode="cover" />
      ) : (
        <View style={styles.imagePlaceholder}>
          <Ionicons name="image-outline" size={32} color="#C7C7CC" />
        </View>
      )}

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
        {price && <Text style={styles.price}>{price}</Text>}
        {item.condition && (
          <Text style={styles.condition}>{item.condition}</Text>
        )}
      </View>

      <TouchableOpacity style={styles.addBtn} onPress={onAdd} activeOpacity={0.8}>
        <Ionicons name="add" size={18} color="#fff" />
        <Text style={styles.addText}>Save</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    margin: 5,
    flex: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
    overflow: 'hidden',
  },
  image: { width: '100%', height: 140, backgroundColor: '#F5F5F7' },
  imagePlaceholder: {
    width: '100%', height: 140, backgroundColor: '#F5F5F7',
    alignItems: 'center', justifyContent: 'center',
  },
  body: { padding: 10, flex: 1 },
  title: { fontSize: 12, fontWeight: '600', color: '#1C1C1E', lineHeight: 17, marginBottom: 5 },
  price: { fontSize: 15, fontWeight: '800', color: '#1C1C1E', marginBottom: 2 },
  condition: { fontSize: 11, color: '#8E8E93', fontWeight: '500' },
  addBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4,
    backgroundColor: '#1C1C1E', margin: 10, marginTop: 6,
    borderRadius: 8, paddingVertical: 8,
  },
  addText: { fontSize: 12, fontWeight: '700', color: '#fff' },
});
