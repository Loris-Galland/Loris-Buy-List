/*
 * Bottom-sheet modal for creating a new wishlist.
 *
 * Features:
 *   - Name input with live preview (icon + name + "0 items")
 *   - Icon picker: horizontal scroll through WISHLIST_ICONS (16 options)
 *   - Color picker: 10-swatch palette from WISHLIST_COLORS
 *   - Create button is disabled until a name is entered
 *
 * On confirm, calls onCreate(wishlist) with a fully formed Wishlist object;
 * the parent screen is responsible for persisting it via storage.saveWishlist.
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
import { WISHLIST_COLORS, WISHLIST_ICONS } from '@/constants/CATEGORIES';
import { Wishlist, generateId } from '@/types';

interface Props {
  visible: boolean;
  onClose: () => void;
  onCreate: (wishlist: Wishlist) => void;
}

export default function CreateWishlistModal({ visible, onClose, onCreate }: Props) {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('bookmark');
  const [color, setColor] = useState(WISHLIST_COLORS[0]);

  const handleCreate = () => {
    if (!name.trim()) return;
    onCreate({
      id: generateId(),
      name: name.trim(),
      icon,
      color,
      createdAt: new Date().toISOString(),
    });
    // Reset form for the next time the modal opens
    setName('');
    setIcon('bookmark');
    setColor(WISHLIST_COLORS[0]);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.handle} />

          <View style={styles.previewRow}>
            <View style={[styles.previewIcon, { backgroundColor: color }]}>
              <Ionicons name={icon as any} size={26} color="#fff" />
            </View>
            <View style={styles.previewText}>
              <Text style={styles.previewName}>{name || 'List name'}</Text>
              <Text style={styles.previewSub}>0 items</Text>
            </View>
          </View>

          <TextInput
            style={styles.input}
            placeholder="List name…"
            placeholderTextColor="#C7C7CC"
            value={name}
            onChangeText={setName}
            maxLength={40}
            autoFocus
          />

          <Text style={styles.sectionLabel}>Icon</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.iconScroll}>
            {WISHLIST_ICONS.map(ic => (
              <TouchableOpacity
                key={ic}
                style={[styles.iconBtn, ic === icon && { backgroundColor: color }]}
                onPress={() => setIcon(ic)}
              >
                <Ionicons
                  name={ic as any}
                  size={20}
                  color={ic === icon ? '#fff' : '#6B7280'}
                />
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={styles.sectionLabel}>Color</Text>
          <View style={styles.colorRow}>
            {WISHLIST_COLORS.map(c => (
              <TouchableOpacity
                key={c}
                style={[
                  styles.colorDot,
                  { backgroundColor: c },
                  c === color && styles.colorDotSelected,
                ]}
                onPress={() => setColor(c)}
              >
                {c === color && (
                  <Ionicons name="checkmark" size={14} color="#fff" />
                )}
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.btnRow}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.createBtn, { backgroundColor: color }, !name.trim() && styles.createBtnDisabled]}
              onPress={handleCreate}
              disabled={!name.trim()}
            >
              <Text style={styles.createText}>Create List</Text>
            </TouchableOpacity>
          </View>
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
  },
  handle: {
    width: 36,
    height: 4,
    backgroundColor: '#E5E5EA',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#F5F5F7',
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
  },
  previewIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewText: { flex: 1 },
  previewName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1C1C1E',
  },
  previewSub: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 2,
  },
  input: {
    borderWidth: 1.5,
    borderColor: '#E5E5EA',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: '#1C1C1E',
    marginBottom: 18,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#8E8E93',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 10,
  },
  iconScroll: {
    marginBottom: 18,
  },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 11,
    backgroundColor: '#F5F5F7',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  colorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 22,
  },
  colorDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorDotSelected: {
    borderWidth: 2,
    borderColor: 'rgba(0,0,0,0.2)',
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: '#F5F5F7',
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#8E8E93',
  },
  createBtn: {
    flex: 2,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
  },
  createBtnDisabled: { opacity: 0.35 },
  createText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
  },
});
