/*
 * Bottom-sheet modal for saving a search result (UnifiedListing) to an
 * existing wishlist.
 *
 * Features:
 *   - Thumbnail preview of the item (title + formatted price)
 *   - Optional short note field (max 100 chars)
 *   - Scrollable list of the user's wishlists; tapping one saves immediately
 *
 * Props:
 *   visible   — controls Modal visibility
 *   item      — the UnifiedListing to save (null hides the preview)
 *   onClose   — called after cancel or successful save
 *   onAdded   — called with the wishlist name after a successful save
 */

import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Wishlist, WishlistItem, generateId } from '@/types';
import { UnifiedListing } from '@/types/listings';
import { storage } from '@/services/storage';

interface Props {
  visible: boolean;
  item: UnifiedListing | null;
  onClose: () => void;
  onAdded: (wishlistName: string) => void;
}

export default function AddToWishlistModal({ visible, item, onClose, onAdded }: Props) {
  const [wishlists, setWishlists] = useState<Wishlist[]>([]);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (visible) {
      setLoading(true);
      storage.getWishlists().then(lists => { setWishlists(lists); setLoading(false); });
      setNotes('');
    }
  }, [visible]);

  // Maps UnifiedListing fields to the WishlistItem shape stored locally
  const handleAdd = async (wishlist: Wishlist) => {
    if (!item || adding) return;
    setAdding(true);

    const wishlistItem: WishlistItem = {
      id: generateId(),
      wishlistId: wishlist.id,
      title: item.title,
      price: item.price !== undefined ? item.price.toFixed(2) : undefined,
      currency: item.currency,
      imageUrl: item.imageUrl,
      buyUrl: item.url,
      source: item.platform === 'ebay' ? 'ebay' : item.platform === 'pokemontcg' ? 'pokemontcg' : 'manual',
      category: '',
      condition: item.condition,
      addedAt: new Date().toISOString(),
      notes: notes.trim() || undefined,
    };

    await storage.addItem(wishlistItem);
    setAdding(false);
    onAdded(wishlist.name);
    onClose();
  };

  if (!item) return null;

  const priceDisplay = item.price !== undefined
    ? item.price.toLocaleString('fr-FR', { style: 'currency', currency: item.currency || 'EUR', maximumFractionDigits: 2 })
    : null;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.handle} />

          <View style={styles.itemPreview}>
            {item.imageUrl ? (
              <Image source={{ uri: item.imageUrl }} style={styles.previewImg} resizeMode="cover" />
            ) : (
              <View style={[styles.previewImg, styles.imgPlaceholder]}>
                <Ionicons name="image-outline" size={22} color="#C7C7CC" />
              </View>
            )}
            <View style={styles.previewInfo}>
              <Text style={styles.previewTitle} numberOfLines={2}>{item.title}</Text>
              {priceDisplay && <Text style={styles.previewPrice}>{priceDisplay}</Text>}
            </View>
          </View>

          <Text style={styles.sectionLabel}>Note (optionnel)</Text>
          <TextInput
            style={styles.notesInput}
            placeholder="Taille, couleur, pourquoi l'acheter…"
            placeholderTextColor="#C7C7CC"
            value={notes}
            onChangeText={setNotes}
            maxLength={100}
          />

          <Text style={styles.sectionLabel}>Ajouter à la liste</Text>

          {loading ? (
            <ActivityIndicator color="#1C1C1E" style={{ marginVertical: 20 }} />
          ) : wishlists.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>Aucune liste. Crées-en une depuis l'onglet Listes.</Text>
            </View>
          ) : (
            <FlatList
              data={wishlists}
              keyExtractor={w => w.id}
              style={styles.list}
              renderItem={({ item: w }) => (
                <TouchableOpacity style={styles.listRow} onPress={() => handleAdd(w)} disabled={adding}>
                  <View style={[styles.listIcon, { backgroundColor: w.color }]}>
                    <Ionicons name={w.icon as any} size={16} color="#fff" />
                  </View>
                  <Text style={styles.listName}>{w.name}</Text>
                  <Ionicons name="add-circle-outline" size={22} color="#1C1C1E" />
                </TouchableOpacity>
              )}
            />
          )}

          <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
            <Text style={styles.cancelText}>Annuler</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 24, paddingBottom: 44, maxHeight: '85%',
  },
  handle: {
    width: 36, height: 4, backgroundColor: '#E5E5EA', borderRadius: 2,
    alignSelf: 'center', marginBottom: 16,
  },
  itemPreview: {
    flexDirection: 'row', backgroundColor: '#F5F5F7', borderRadius: 12,
    padding: 12, marginBottom: 16, gap: 12,
  },
  previewImg: { width: 58, height: 58, borderRadius: 8, backgroundColor: '#E5E5EA' },
  imgPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  previewInfo: { flex: 1, justifyContent: 'center' },
  previewTitle: { fontSize: 13, fontWeight: '600', color: '#1C1C1E', lineHeight: 18 },
  previewPrice: { fontSize: 15, fontWeight: '800', color: '#1C1C1E', marginTop: 4 },
  sectionLabel: {
    fontSize: 11, fontWeight: '700', color: '#8E8E93',
    textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 8,
  },
  notesInput: {
    borderWidth: 1.5, borderColor: '#E5E5EA', borderRadius: 10,
    padding: 12, fontSize: 14, color: '#1C1C1E', marginBottom: 16,
  },
  list: { maxHeight: 240, marginBottom: 12 },
  listRow: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: '#F5F5F7', gap: 12,
  },
  listIcon: { width: 34, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  listName: { flex: 1, fontSize: 15, fontWeight: '600', color: '#1C1C1E' },
  emptyState: { paddingVertical: 20, alignItems: 'center' },
  emptyText: { fontSize: 14, color: '#8E8E93', textAlign: 'center' },
  cancelBtn: { backgroundColor: '#F5F5F7', borderRadius: 14, padding: 16, alignItems: 'center' },
  cancelText: { fontSize: 15, fontWeight: '600', color: '#8E8E93' },
});
