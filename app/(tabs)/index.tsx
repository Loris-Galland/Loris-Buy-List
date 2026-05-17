import { useCallback, useEffect, useState } from 'react'
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import Animated, {
  cancelAnimation,
  FadeIn,
  FadeInDown,
  FadeInRight,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated'

import { CATEGORIES } from '@/constants/CATEGORIES'
import { storage } from '@/services/storage'
import { searchStore } from '@/services/searchStore'
import { Wishlist } from '@/types'

function PressableScale({
  children,
  style,
  onPress,
  scale = 0.96,
}: {
  children: React.ReactNode
  style?: object
  onPress: () => void
  scale?: number
}) {
  const s = useSharedValue(1)
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }))
  useEffect(() => { return () => { cancelAnimation(s) } }, [s])
  return (
    <Animated.View style={[animStyle, style]}>
      <TouchableOpacity
        onPress={onPress}
        onPressIn={() => { s.value = withSpring(scale, { damping: 14, stiffness: 450 }) }}
        onPressOut={() => { s.value = withSpring(1, { damping: 11, stiffness: 200 }) }}
        activeOpacity={1}
      >
        {children}
      </TouchableOpacity>
    </Animated.View>
  )
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const [wishlists, setWishlists] = useState<Wishlist[]>([])
  const [itemCounts, setItemCounts] = useState<Record<string, number>>({})

  useFocusEffect(
    useCallback(() => {
      ;(async () => {
        const lists = await storage.getWishlists()
        setWishlists(lists.slice(0, 5))
        const counts: Record<string, number> = {}
        await Promise.all(
          lists.slice(0, 5).map(async l => {
            counts[l.id] = await storage.getItemCount(l.id)
          }),
        )
        setItemCounts(counts)
      })()
    }, []),
  )

  const handleCategoryPress = (keywords: string, label: string, categoryId: string) => {
    searchStore.set(keywords || label, categoryId)
    router.push('/discover' as any)
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Hero */}
      <Animated.View entering={FadeIn.duration(500)} style={styles.hero}>
        <View style={styles.heroIcon}>
          <Ionicons name="bag" size={28} color="#fff" />
        </View>
        <View style={styles.heroText}>
          <Text style={styles.heroTitle}>Loris Buy List</Text>
          <Text style={styles.heroSubtitle}>Find & track what you collect</Text>
        </View>
      </Animated.View>

      {/* Quick actions */}
      <Animated.View
        entering={FadeInDown.delay(80).springify().damping(20)}
        style={styles.quickRow}
      >
        <PressableScale
          style={{ flex: 1 }}
          onPress={() => router.push('/discover' as any)}
          scale={0.97}
        >
          <View style={[styles.searchPill, { flex: 1 }]}>
            <Ionicons name="search" size={16} color="#8E8E93" />
            <Text style={styles.searchPillText}>Search collectables…</Text>
          </View>
        </PressableScale>
        <PressableScale
          onPress={() => router.push('/card-scanner' as any)}
          scale={0.93}
        >
          <View style={styles.scanBtn}>
            <Ionicons name="scan" size={18} color="#fff" />
            <Text style={styles.scanBtnText}>Scan</Text>
          </View>
        </PressableScale>
      </Animated.View>

      {/* Categories */}
      <Animated.View entering={FadeInDown.delay(140).springify().damping(20)}>
        <Text style={styles.sectionLabel}>Browse by category</Text>
      </Animated.View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.catRow}
      >
        {CATEGORIES.map((item, index) => (
          <Animated.View
            key={item.id}
            entering={FadeInRight.delay(index * 40)
              .springify()
              .damping(18)
              .stiffness(110)}
          >
            <PressableScale
              style={styles.catChip}
              onPress={() => handleCategoryPress(item.keywords, item.label, item.id)}
              scale={0.9}
            >
              <View style={[styles.catChipIcon, { backgroundColor: item.color }]}>
                <Ionicons name={item.icon as any} size={18} color="#fff" />
              </View>
              <Text style={styles.catChipLabel} numberOfLines={1}>{item.label}</Text>
            </PressableScale>
          </Animated.View>
        ))}
      </ScrollView>

      {/* Wishlists preview */}
      <Animated.View
        entering={FadeInDown.delay(200).springify().damping(20)}
        style={styles.sectionRow}
      >
        <Text style={styles.sectionLabel}>My Lists</Text>
        <TouchableOpacity onPress={() => router.push('/lists' as any)}>
          <Text style={styles.seeAll}>See all</Text>
        </TouchableOpacity>
      </Animated.View>

      {wishlists.length === 0 ? (
        <Animated.View entering={FadeInDown.delay(260).springify().damping(20)}>
          <PressableScale
            onPress={() => router.push('/lists' as any)}
            scale={0.98}
          >
            <View style={styles.emptyLists}>
              <Ionicons name="bookmark-outline" size={22} color="#C7C7CC" />
              <Text style={styles.emptyListsText}>Create your first list</Text>
              <Ionicons name="chevron-forward" size={16} color="#C7C7CC" />
            </View>
          </PressableScale>
        </Animated.View>
      ) : (
        <View style={styles.wishlistCol}>
          {wishlists.map((w, index) => (
            <Animated.View
              key={w.id}
              entering={FadeInDown.delay(260 + index * 60)
                .springify()
                .damping(18)}
            >
              <TouchableOpacity
                style={[
                  styles.wishlistRow,
                  index === wishlists.length - 1 && styles.wishlistRowLast,
                ]}
                activeOpacity={0.75}
                onPress={() => router.push(`/wishlist/${w.id}` as any)}
              >
                <View style={[styles.wishlistIcon, { backgroundColor: w.color }]}>
                  <Ionicons name={w.icon as any} size={17} color="#fff" />
                </View>
                <Text style={styles.wishlistName} numberOfLines={1}>{w.name}</Text>
                <Text style={styles.wishlistCount}>
                  {itemCounts[w.id] ?? 0}{' '}
                  {(itemCounts[w.id] ?? 0) === 1 ? 'item' : 'items'}
                </Text>
                <Ionicons name="chevron-forward" size={16} color="#C7C7CC" />
              </TouchableOpacity>
            </Animated.View>
          ))}
        </View>
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: '#F5F5F7',
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 18,
  },
  heroIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: '#1C1C1E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroText: {
    flex: 1,
  },
  heroTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#1C1C1E',
  },
  heroSubtitle: {
    fontSize: 13,
    color: '#8E8E93',
    fontWeight: '500',
    marginTop: 2,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 13,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  searchPillText: {
    fontSize: 15,
    color: '#C7C7CC',
    fontWeight: '500',
  },
  scanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#1C1C1E',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 13,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 6,
    elevation: 4,
  },
  scanBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#8E8E93',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 10,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    marginTop: 24,
  },
  seeAll: {
    fontSize: 13,
    color: '#1C1C1E',
    fontWeight: '600',
  },
  catRow: {
    paddingRight: 4,
    marginBottom: 4,
    gap: 10,
  },
  catChip: {
    alignItems: 'center',
    gap: 6,
    width: 76,
  },
  catChipIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catChipLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#1C1C1E',
    textAlign: 'center',
  },
  emptyLists: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  emptyListsText: {
    flex: 1,
    fontSize: 15,
    color: '#C7C7CC',
    fontWeight: '500',
  },
  wishlistCol: {
    backgroundColor: '#fff',
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 2,
  },
  wishlistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F7',
  },
  wishlistRowLast: {
    borderBottomWidth: 0,
  },
  wishlistIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wishlistName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: '#1C1C1E',
  },
  wishlistCount: {
    fontSize: 13,
    color: '#8E8E93',
    fontWeight: '500',
  },
})
