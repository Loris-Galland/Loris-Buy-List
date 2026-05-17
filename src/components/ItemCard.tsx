/*
 * Row card for a saved WishlistItem inside the wishlist detail screen.
 *
 * Features:
 *   - Thumbnail image (or placeholder icon)
 *   - Title, price, condition badge, source badge (eBay / Manual), notes
 *   - Tapping the card or "Open link" opens the original buy URL
 *   - Trash icon triggers the parent's delete confirmation
 */

import { Image, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { WishlistItem } from '@/types';

interface Props {
  item: WishlistItem;
  onDelete: () => void;
}

export default function ItemCard({ item, onDelete }: Props) {
  const handleOpen = () => Linking.openURL(item.buyUrl).catch(() => {});

  return (
    <View style={styles.card}>
      <TouchableOpacity onPress={handleOpen} activeOpacity={0.9} style={styles.row}>
        {item.imageUrl ? (
          <Image source={{ uri: item.imageUrl }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Ionicons name="image-outline" size={28} color="#C7C7CC" />
          </View>
        )}

        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={2}>{item.title}</Text>

          <View style={styles.metaRow}>
            {item.price && (
              <Text style={styles.price}>
                {item.currency === 'USD' ? '$' : '€'}{item.price}
              </Text>
            )}
            {item.condition && (
              <View style={styles.condBadge}>
                <Text style={styles.condText}>{item.condition}</Text>
              </View>
            )}
          </View>

          <View style={styles.metaRow}>
            <View style={[styles.srcBadge, item.source === 'ebay' ? styles.ebayBadge : styles.manualBadge]}>
              <Text style={styles.srcText}>{item.source === 'ebay' ? 'eBay' : 'Manual'}</Text>
            </View>
            {item.notes ? (
              <Text style={styles.notes} numberOfLines={1}>{item.notes}</Text>
            ) : null}
          </View>
        </View>
      </TouchableOpacity>

      <View style={styles.footer}>
        <TouchableOpacity onPress={handleOpen} style={styles.openBtn}>
          <Ionicons name="open-outline" size={15} color="#3B82F6" />
          <Text style={styles.openText}>Open link</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onDelete} style={styles.deleteBtn}>
          <Ionicons name="trash-outline" size={17} color="#EF4444" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    marginHorizontal: 16,
    marginVertical: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    padding: 12,
    gap: 12,
  },
  image: {
    width: 80,
    height: 80,
    borderRadius: 10,
    backgroundColor: '#F5F5F7',
  },
  imagePlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 10,
    backgroundColor: '#F5F5F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1C1C1E',
    lineHeight: 19,
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
    flexWrap: 'wrap',
  },
  price: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1C1C1E',
  },
  condBadge: {
    backgroundColor: '#F5F5F7',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  condText: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '500',
  },
  srcBadge: {
    borderRadius: 5,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  ebayBadge: { backgroundColor: '#FEE2E2' },
  manualBadge: { backgroundColor: '#DCFCE7' },
  srcText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#1C1C1E',
    letterSpacing: 0.2,
  },
  notes: {
    fontSize: 12,
    color: '#8E8E93',
    flex: 1,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F5F5F7',
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  openBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
  },
  openText: {
    fontSize: 13,
    color: '#3B82F6',
    fontWeight: '600',
  },
  deleteBtn: { padding: 4 },
});
