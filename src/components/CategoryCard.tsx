/*
 * Grid tile for a single browse category in the Discover tab.
 * Displays the category icon on a tinted background and the label below.
 * Used in a 3-column FlatList; flex layout is controlled by the parent.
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
import { Category } from '@/constants/CATEGORIES'

interface Props {
  category: Category
  onPress: () => void
  index?: number
}

export default function CategoryCard({ category, onPress, index = 0 }: Props) {
  const scale = useSharedValue(1)

  const wrapStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }))

  return (
    <Animated.View
      style={[styles.wrapper, wrapStyle]}
      entering={FadeInDown.delay(index * 45)
        .springify()
        .damping(18)
        .stiffness(100)}
    >
      <TouchableOpacity
        style={styles.card}
        onPress={onPress}
        onPressIn={() => {
          scale.value = withSpring(0.91, { damping: 14, stiffness: 450 })
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 11, stiffness: 200 })
        }}
        activeOpacity={1}
      >
        <View style={[styles.iconBg, { backgroundColor: category.color + '18' }]}>
          <Ionicons name={category.icon as any} size={26} color={category.color} />
        </View>
        <Text style={styles.label} numberOfLines={2}>{category.label}</Text>
      </TouchableOpacity>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    margin: 5,
    padding: 14,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 5,
    elevation: 2,
    minHeight: 100,
    justifyContent: 'center',
    gap: 8,
  },
  iconBg: {
    width: 52,
    height: 52,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1C1C1E',
    textAlign: 'center',
    lineHeight: 16,
  },
})
