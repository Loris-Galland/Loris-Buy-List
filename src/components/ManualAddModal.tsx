/*
 * Bottom-sheet modal for manually adding an item to a wishlist (no search).
 *
 * Required fields: title, buy link (URL).
 * Optional fields: price, image URL, category (horizontal chip picker), notes.
 *
 * Creates a WishlistItem with source: 'manual'. The parent screen is
 * responsible for persisting the item via storage.addItem().
 */

import { useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CATEGORIES } from '@/constants/CATEGORIES';
import { WishlistItem, generateId } from '@/types';

interface Props {
  visible: boolean;
  wishlistId: string;
  onClose: () => void;
  onAdd: (item: WishlistItem) => void;
}

export default function ManualAddModal({ visible, wishlistId, onClose, onAdd }: Props) {
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [price, setPrice] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [category, setCategory] = useState('other');
  const [notes, setNotes] = useState('');

  const reset = () => {
    setTitle(''); setUrl(''); setPrice('');
    setImageUrl(''); setCategory('other'); setNotes('');
  };

  const handleAdd = () => {
    if (!title.trim() || !url.trim()) return;
    onAdd({
      id: generateId(),
      wishlistId,
      title: title.trim(),
      price: price.trim() || undefined,
      imageUrl: imageUrl.trim() || undefined,
      buyUrl: url.trim(),
      source: 'manual',
      category,
      addedAt: new Date().toISOString(),
      notes: notes.trim() || undefined,
    });
    reset();
    onClose();
  };

  // Both title and URL are required before enabling the Add button
  const isValid = title.trim().length > 0 && url.trim().length > 0;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.sheetTitle}>Add Item Manually</Text>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <Text style={styles.label}>Title *</Text>
            <TextInput
              style={styles.input}
              placeholder="Item title"
              placeholderTextColor="#C7C7CC"
              value={title}
              onChangeText={setTitle}
              maxLength={120}
            />

            <Text style={styles.label}>Buy link *</Text>
            <TextInput
              style={styles.input}
              placeholder="https://…"
              placeholderTextColor="#C7C7CC"
              value={url}
              onChangeText={setUrl}
              keyboardType="url"
              autoCapitalize="none"
            />

            <View style={styles.row2}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Price</Text>
                <TextInput
                  style={styles.input}
                  placeholder="0.00"
                  placeholderTextColor="#C7C7CC"
                  value={price}
                  onChangeText={setPrice}
                  keyboardType="decimal-pad"
                />
              </View>
            </View>

            <Text style={styles.label}>Image URL (optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="https://…"
              placeholderTextColor="#C7C7CC"
              value={imageUrl}
              onChangeText={setImageUrl}
              keyboardType="url"
              autoCapitalize="none"
            />

            <Text style={styles.label}>Category</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.catScroll}
              contentContainerStyle={styles.catContent}
            >
              {CATEGORIES.map(cat => (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.catChip,
                    cat.id === category && { backgroundColor: cat.color, borderColor: cat.color },
                  ]}
                  onPress={() => setCategory(cat.id)}
                >
                  <Ionicons
                    name={cat.icon as any}
                    size={14}
                    color={cat.id === category ? '#fff' : cat.color}
                  />
                  <Text style={[styles.catLabel, cat.id === category && styles.catLabelSelected]}>
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.label}>Notes (optional)</Text>
            <TextInput
              style={[styles.input, styles.notesInput]}
              placeholder="Size, condition, edition…"
              placeholderTextColor="#C7C7CC"
              value={notes}
              onChangeText={setNotes}
              multiline
              maxLength={200}
            />

            <View style={styles.btnRow}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => { reset(); onClose(); }}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.addBtn, !isValid && styles.addBtnDisabled]}
                onPress={handleAdd}
                disabled={!isValid}
              >
                <Ionicons name="add" size={18} color="#fff" />
                <Text style={styles.addText}>Add Item</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 44,
    maxHeight: '92%',
  },
  handle: {
    width: 36, height: 4, backgroundColor: '#E5E5EA', borderRadius: 2,
    alignSelf: 'center', marginBottom: 16,
  },
  sheetTitle: { fontSize: 20, fontWeight: '800', color: '#1C1C1E', marginBottom: 20 },
  label: {
    fontSize: 11, fontWeight: '700', color: '#8E8E93',
    textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 7,
  },
  input: {
    borderWidth: 1.5, borderColor: '#E5E5EA', borderRadius: 11,
    padding: 13, fontSize: 15, color: '#1C1C1E', marginBottom: 14,
  },
  notesInput: { height: 76, textAlignVertical: 'top' },
  row2: { flexDirection: 'row', gap: 10 },
  catScroll: { marginBottom: 14 },
  catContent: { paddingRight: 8 },
  catChip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    borderWidth: 1.5, borderColor: '#E5E5EA', borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 8, marginRight: 8, backgroundColor: '#F5F5F7',
  },
  catLabel: { fontSize: 12, fontWeight: '600', color: '#6B7280' },
  catLabelSelected: { color: '#fff' },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 4, marginBottom: 8 },
  cancelBtn: {
    flex: 1, backgroundColor: '#F5F5F7', borderRadius: 14, padding: 16, alignItems: 'center',
  },
  cancelText: { fontSize: 15, fontWeight: '600', color: '#8E8E93' },
  addBtn: {
    flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, backgroundColor: '#1C1C1E', borderRadius: 14, padding: 16,
  },
  addBtnDisabled: { opacity: 0.35 },
  addText: { fontSize: 15, fontWeight: '700', color: '#fff' },
});
