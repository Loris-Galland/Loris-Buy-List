/*
 * Horizontal chip-row filter bar shown above search results when the user
 * has browsed to a specific category in Discover.
 *
 * Reads filter groups from CATEGORY_FILTERS[categoryId]. If the category has
 * no filters defined the component renders nothing (returns null).
 *
 * Chip behaviour: tapping a chip selects it; tapping the same chip again
 * deselects it (toggle). Only one value per filter key can be active at a time.
 */

import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { CATEGORY_FILTERS, FilterGroup } from '@/types/listings'

interface Props {
  categoryId: string
  filters: Record<string, string>
  onChange: (filters: Record<string, string>) => void
}

export default function CategoryFilters({ categoryId, filters, onChange }: Props) {
  const groups: FilterGroup[] = CATEGORY_FILTERS[categoryId] ?? []
  if (groups.length === 0) return null

  // Toggle: deselects if already active, otherwise selects
  const toggle = (key: string, value: string) => {
    if (filters[key] === value) {
      const next = { ...filters }
      delete next[key]
      onChange(next)
    } else {
      onChange({ ...filters, [key]: value })
    }
  }

  return (
    <View style={styles.container}>
      {groups.map(group => (
        <View key={group.key} style={styles.group}>
          <Text style={styles.groupLabel}>{group.label}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {group.options.map(opt => {
              const selected = filters[group.key] === opt
              return (
                <TouchableOpacity
                  key={opt}
                  style={[styles.chip, selected && styles.chipSelected]}
                  activeOpacity={0.7}
                  onPress={() => toggle(group.key, opt)}
                >
                  <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                    {opt}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F7',
    gap: 6,
  },
  group: {
    gap: 4,
  },
  groupLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#8E8E93',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingHorizontal: 16,
  },
  chipRow: {
    paddingHorizontal: 14,
    gap: 6,
  },
  chip: {
    borderWidth: 1.5,
    borderColor: '#E5E5EA',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
    backgroundColor: '#fff',
  },
  chipSelected: {
    backgroundColor: '#1C1C1E',
    borderColor: '#1C1C1E',
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1C1C1E',
  },
  chipTextSelected: {
    color: '#fff',
  },
})
