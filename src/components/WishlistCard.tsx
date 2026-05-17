/*
 * Row card for a Wishlist entry in the My Lists screen.
 *
 * Displays: colored left stripe, icon on tinted background, list name,
 * item count, and a chevron. Long-press triggers the delete confirmation
 * handled by the parent screen (lists.tsx).
 * Spring press scale + staggered FadeInDown entrance via react-native-reanimated.
 */

import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated'
import { Ionicons } from '@expo/vector-icons'
import { Wishlist } from '@/types'

interface Props {
  wishlist: Wishlist
  itemCount: number
  onPress: () => void
  onLongPress: () => void
  index?: number
}

export default function WishlistCard({
  wishlist,
  itemCount,
  onPress,
  onLongPress,
  index = 0,
}: Props) {
  const scale = useSharedValue(1)

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }))

  return (
    <Animated.View
      style={cardStyle}
      entering={FadeInDown.delay(index * 70)
        .springify()
        .damping(18)
        .stiffness(100)}
    >
      <TouchableOpacity
        style={styles.card}
        onPress={onPress}
        onLongPress={onLongPress}
        onPressIn={() => {
          scale.value = withSpring(0.97, { damping: 15, stiffness: 400 })
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 11, stiffness: 200 })
        }}
        activeOpacity={1}
      >
        <View style={[styles.stripe, { backgroundColor: wishlist.color }]} />
        <View style={[styles.iconWrap, { backgroundColor: wishlist.color + '18' }]}>
          <Ionicons name={wishlist.icon as any} size={20} color={wishlist.color} />
        </View>
        <View style={styles.text}>
          <Text style={styles.name} numberOfLines={1}>{wishlist.name}</Text>
          <Text style={styles.count}>
            {itemCount} {itemCount === 1 ? 'item' : 'items'}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={16} color="#C7C7CC" />
      </TouchableOpacity>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 14,
    marginHorizontal: 16,
    marginVertical: 5,
    paddingRight: 16,
    paddingVertical: 14,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 2,
    gap: 12,
  },
  stripe: {
    width: 4,
    alignSelf: 'stretch',
    borderTopLeftRadius: 14,
    borderBottomLeftRadius: 14,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1 },
  name: { fontSize: 15, fontWeight: '700', color: '#1C1C1E' },
  count: { fontSize: 12, color: '#8E8E93', marginTop: 2, fontWeight: '500' },
})
