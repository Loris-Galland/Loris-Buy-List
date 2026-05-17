/*
 * Modal picker for Pokémon TCG sets.
 * Loads all sets from the pokemon-sets edge function, displays them
 * sorted by release date (newest first), with a live search filter.
 *
 * Props:
 *   visible    — controls modal visibility
 *   selectedId — currently selected set id (or undefined for "all")
 *   onSelect   — called with the chosen set (null = all extensions)
 *   onClose    — called when the modal is dismissed
 */

import { useEffect, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { fetchPokemonSets } from '@/services/api'
import { PokemonSetSummary } from '@/types/pokemon'

interface Props {
  visible: boolean
  selectedId?: string
  onSelect: (set: PokemonSetSummary | null) => void
  onClose: () => void
}

export default function PokemonSetPicker({ visible, selectedId, onSelect, onClose }: Props) {
  const [sets, setSets] = useState<PokemonSetSummary[]>([])
  const [filter, setFilter] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (visible && sets.length === 0) {
      setLoading(true)
      fetchPokemonSets()
        .then(s => setSets(s))
        .finally(() => setLoading(false))
    }
  }, [visible])

  const filtered = filter.trim()
    ? sets.filter(s =>
        s.name.toLowerCase().includes(filter.toLowerCase()) ||
        s.series.toLowerCase().includes(filter.toLowerCase())
      )
    : sets

  const handleSelect = (set: PokemonSetSummary | null) => {
    onSelect(set)
    onClose()
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Extension</Text>
          <TouchableOpacity
            onPress={onClose}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="close" size={22} color="#1C1C1E" />
          </TouchableOpacity>
        </View>

        {/* Search bar */}
        <View style={styles.searchRow}>
          <Ionicons name="search" size={15} color="#8E8E93" />
          <TextInput
            style={styles.searchInput}
            placeholder="Chercher une extension…"
            placeholderTextColor="#C7C7CC"
            value={filter}
            onChangeText={setFilter}
            autoFocus
            autoCorrect={false}
          />
          {filter.length > 0 && (
            <TouchableOpacity onPress={() => setFilter('')}>
              <Ionicons name="close-circle" size={16} color="#C7C7CC" />
            </TouchableOpacity>
          )}
        </View>

        {/* "All sets" row */}
        <TouchableOpacity
          style={[styles.setRow, !selectedId && styles.setRowSelected]}
          onPress={() => handleSelect(null)}
          activeOpacity={0.75}
        >
          <View style={styles.setInfo}>
            <Text style={[styles.setName, !selectedId && styles.setNameSelected]}>
              Toutes les extensions
            </Text>
          </View>
          {!selectedId && <Ionicons name="checkmark" size={18} color="#0891B2" />}
        </TouchableOpacity>

        <View style={styles.divider} />

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="small" color="#8E8E93" />
            <Text style={styles.loadingText}>Chargement des extensions…</Text>
          </View>
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={s => s.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[styles.setRow, selectedId === item.id && styles.setRowSelected]}
                onPress={() => handleSelect(item)}
                activeOpacity={0.75}
              >
                <View style={styles.setInfo}>
                  <Text
                    style={[styles.setName, selectedId === item.id && styles.setNameSelected]}
                    numberOfLines={1}
                  >
                    {item.name}
                  </Text>
                  <Text style={styles.setMeta}>
                    {item.series} · {item.releaseDate} · {item.total} cartes
                  </Text>
                </View>
                {selectedId === item.id && (
                  <Ionicons name="checkmark" size={18} color="#0891B2" />
                )}
              </TouchableOpacity>
            )}
            ItemSeparatorComponent={() => <View style={styles.divider} />}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F7' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 20, paddingBottom: 12,
    backgroundColor: '#fff',
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#E5E5EA',
  },
  title: { fontSize: 17, fontWeight: '700', color: '#1C1C1E' },
  searchRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#fff', marginHorizontal: 16, marginVertical: 10,
    borderRadius: 12, paddingHorizontal: 13, paddingVertical: 10,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
  },
  searchInput: { flex: 1, fontSize: 14, color: '#1C1C1E' },
  setRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 13,
    backgroundColor: '#fff',
  },
  setRowSelected: { backgroundColor: '#EFF6FF' },
  setInfo: { flex: 1 },
  setName: { fontSize: 14, fontWeight: '600', color: '#1C1C1E' },
  setNameSelected: { color: '#0891B2' },
  setMeta: { fontSize: 11, color: '#8E8E93', fontWeight: '500', marginTop: 2 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: '#E5E5EA', marginLeft: 20 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingTop: 40 },
  loadingText: { fontSize: 13, color: '#8E8E93' },
})
