import { useCallback, useState } from 'react'
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import Animated, {
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated'

import ItemCard from '@/components/ItemCard'
import ManualAddModal from '@/components/ManualAddModal'
import { storage } from '@/services/storage'
import { Wishlist, WishlistItem } from '@/types'

export default function WishlistDetailScreen() {
  const insets = useSafeAreaInsets()
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const [wishlist, setWishlist] = useState<Wishlist | null>(null)
  const [items, setItems] = useState<WishlistItem[]>([])
  const [showManualAdd, setShowManualAdd] = useState(false)

  const load = useCallback(async () => {
    const lists = await storage.getWishlists()
    setWishlist(lists.find(w => w.id === id) ?? null)
    setItems(await storage.getItems(id))
  }, [id])

  useFocusEffect(useCallback(() => { load() }, [load]))

  const handleDelete = (item: WishlistItem) => {
    Alert.alert('Remove item?', item.title, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await storage.removeItem(id, item.id)
          load()
        },
      },
    ])
  }

  const handleManualAdd = async (item: WishlistItem) => {
    await storage.addItem(item)
    load()
  }

  const fabScale = useSharedValue(1)
  const fabStyle = useAnimatedStyle(() => ({
    transform: [{ scale: fabScale.value }],
  }))

  if (!wishlist) return null

  return (
    <View style={[styles.safe, { paddingTop: insets.top }]}>
      <Animated.View entering={FadeIn.duration(300)} style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color="#1C1C1E" />
        </TouchableOpacity>

        <View style={[styles.listIcon, { backgroundColor: wishlist.color }]}>
          <Ionicons name={wishlist.icon as any} size={18} color="#fff" />
        </View>

        <Text style={styles.headerTitle} numberOfLines={1}>{wishlist.name}</Text>

        <Text style={styles.headerCount}>
          {items.length} {items.length === 1 ? 'item' : 'items'}
        </Text>
      </Animated.View>

      <View style={[styles.colorLine, { backgroundColor: wishlist.color }]} />

      {items.length === 0 ? (
        <Animated.View
          entering={FadeInDown.delay(100).springify().damping(20)}
          style={styles.empty}
        >
          <View style={styles.emptyIconWrap}>
            <Ionicons name="bag-outline" size={36} color="#C7C7CC" />
          </View>
          <Text style={styles.emptyTitle}>List is empty</Text>
          <Text style={styles.emptyText}>
            Search for items in the Discover tab, or add one manually below
          </Text>
        </Animated.View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={i => i.id}
          renderItem={({ item, index }) => (
            <Animated.View
              entering={FadeInDown.delay(Math.min(index, 6) * 55)
                .springify()
                .damping(18)}
            >
              <ItemCard item={item} onDelete={() => handleDelete(item)} />
            </Animated.View>
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}

      <Animated.View style={[styles.fabWrap, { bottom: Math.max(insets.bottom + 16, 28) }, fabStyle]}>
        <TouchableOpacity
          style={[styles.fab, { backgroundColor: wishlist.color }]}
          onPress={() => setShowManualAdd(true)}
          onPressIn={() => {
            fabScale.value = withSpring(0.88, { damping: 12, stiffness: 450 })
          }}
          onPressOut={() => {
            fabScale.value = withSpring(1, { damping: 10, stiffness: 200 })
          }}
          activeOpacity={1}
        >
          <Ionicons name="add" size={26} color="#fff" />
        </TouchableOpacity>
      </Animated.View>

      <ManualAddModal
        visible={showManualAdd}
        wishlistId={id}
        onClose={() => setShowManualAdd(false)}
        onAdd={handleManualAdd}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F5F5F7',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    gap: 10,
  },
  backBtn: {
    padding: 2,
  },
  listIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '800',
    color: '#1C1C1E',
  },
  headerCount: {
    fontSize: 13,
    color: '#8E8E93',
    fontWeight: '600',
  },
  colorLine: {
    height: 3,
  },
  list: {
    paddingTop: 8,
    paddingBottom: 100,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    paddingBottom: 80,
    gap: 10,
  },
  emptyIconWrap: {
    width: 70,
    height: 70,
    borderRadius: 18,
    backgroundColor: '#F5F5F7',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#E5E5EA',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1C1C1E',
  },
  emptyText: {
    fontSize: 14,
    color: '#8E8E93',
    textAlign: 'center',
    lineHeight: 20,
  },
  fabWrap: {
    position: 'absolute',
    bottom: 28,
    right: 22,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 8,
  },
})
