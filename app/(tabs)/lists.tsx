import { useCallback, useState } from 'react'
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import Animated, {
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated'

import WishlistCard from '@/components/WishlistCard'
import CreateWishlistModal from '@/components/CreateWishlistModal'
import { storage } from '@/services/storage'
import { Wishlist } from '@/types'

export default function ListsScreen() {
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const [wishlists, setWishlists] = useState<Wishlist[]>([])
  const [itemCounts, setItemCounts] = useState<Record<string, number>>({})
  const [showCreate, setShowCreate] = useState(false)

  const load = useCallback(async () => {
    const lists = await storage.getWishlists()
    setWishlists(lists)
    const counts: Record<string, number> = {}
    await Promise.all(
      lists.map(async l => {
        counts[l.id] = await storage.getItemCount(l.id)
      }),
    )
    setItemCounts(counts)
  }, [])

  useFocusEffect(useCallback(() => { load() }, [load]))

  const handleCreate = async (wishlist: Wishlist) => {
    await storage.saveWishlist(wishlist)
    load()
  }

  const handleLongPress = (wishlist: Wishlist) => {
    Alert.alert(`Delete "${wishlist.name}"?`, 'All items inside will be removed.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await storage.deleteWishlist(wishlist.id)
          load()
        },
      },
    ])
  }

  const addBtnScale = useSharedValue(1)
  const addBtnStyle = useAnimatedStyle(() => ({
    transform: [{ scale: addBtnScale.value }],
  }))

  return (
    <View style={[styles.safe, { paddingTop: insets.top }]}>
      <Animated.View entering={FadeIn.duration(400)} style={styles.header}>
        <View>
          <Text style={styles.title}>My Lists</Text>
          <Text style={styles.subtitle}>
            {wishlists.length === 0
              ? 'Start saving items you want'
              : `${wishlists.length} ${wishlists.length === 1 ? 'list' : 'lists'}`}
          </Text>
        </View>
        <Animated.View style={addBtnStyle}>
          <TouchableOpacity
            style={styles.newBtn}
            onPress={() => setShowCreate(true)}
            onPressIn={() => {
              addBtnScale.value = withSpring(0.88, { damping: 12, stiffness: 450 })
            }}
            onPressOut={() => {
              addBtnScale.value = withSpring(1, { damping: 10, stiffness: 200 })
            }}
            activeOpacity={1}
          >
            <Ionicons name="add" size={22} color="#fff" />
          </TouchableOpacity>
        </Animated.View>
      </Animated.View>

      {wishlists.length === 0 ? (
        <Animated.View
          entering={FadeInDown.delay(100).springify().damping(20)}
          style={styles.empty}
        >
          <View style={styles.emptyIconWrap}>
            <Ionicons name="bookmark-outline" size={40} color="#C7C7CC" />
          </View>
          <Text style={styles.emptyTitle}>No lists yet</Text>
          <Text style={styles.emptyText}>
            Create a list to start saving items you want to buy
          </Text>
          <TouchableOpacity style={styles.emptyBtn} onPress={() => setShowCreate(true)}>
            <Ionicons name="add" size={18} color="#fff" />
            <Text style={styles.emptyBtnText}>Create a list</Text>
          </TouchableOpacity>
        </Animated.View>
      ) : (
        <FlatList
          data={wishlists}
          keyExtractor={w => w.id}
          renderItem={({ item, index }) => (
            <WishlistCard
              wishlist={item}
              itemCount={itemCounts[item.id] ?? 0}
              onPress={() => router.push(`/wishlist/${item.id}`)}
              onLongPress={() => handleLongPress(item)}
              index={Math.min(index, 7)}
            />
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}

      <CreateWishlistModal
        visible={showCreate}
        onClose={() => setShowCreate(false)}
        onCreate={handleCreate}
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
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 14,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1C1C1E',
  },
  subtitle: {
    fontSize: 13,
    color: '#8E8E93',
    marginTop: 2,
    fontWeight: '500',
  },
  newBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1C1C1E',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 6,
    elevation: 4,
  },
  list: {
    paddingTop: 4,
    paddingBottom: 24,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    gap: 10,
  },
  emptyIconWrap: {
    width: 80,
    height: 80,
    borderRadius: 20,
    backgroundColor: '#F5F5F7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    borderWidth: 1.5,
    borderColor: '#E5E5EA',
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1C1C1E',
  },
  emptyText: {
    fontSize: 14,
    color: '#8E8E93',
    textAlign: 'center',
    lineHeight: 20,
  },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#1C1C1E',
    borderRadius: 12,
    paddingHorizontal: 22,
    paddingVertical: 13,
    marginTop: 6,
  },
  emptyBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
  },
})
