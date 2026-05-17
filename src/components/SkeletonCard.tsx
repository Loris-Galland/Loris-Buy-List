/*
 * Skeleton placeholder cards for loading states.
 * Pulsing opacity animation via react-native-reanimated.
 * Use SkeletonListingCard in place of real ListingCards while fetching.
 */

import { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated'

function SkeletonBlock({ style }: { style?: object }) {
  const opacity = useSharedValue(0.6)

  useEffect(() => {
    opacity.value = withRepeat(
      withTiming(0.3, { duration: 850, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    )
    return () => { cancelAnimation(opacity) }
  }, [opacity])

  const animStyle = useAnimatedStyle(() => ({ opacity: opacity.value }))

  return <Animated.View style={[styles.block, style, animStyle]} />
}

export function SkeletonListingCard() {
  return (
    <View style={styles.card}>
      <SkeletonBlock style={styles.image} />
      <View style={styles.body}>
        <View style={styles.row}>
          <SkeletonBlock style={styles.badge} />
        </View>
        <SkeletonBlock style={styles.titleLine} />
        <SkeletonBlock style={styles.subtitleLine} />
        <SkeletonBlock style={styles.priceLine} />
        <View style={styles.row}>
          <SkeletonBlock style={styles.btn} />
          <SkeletonBlock style={styles.btn} />
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  block: {
    backgroundColor: '#E5E5EA',
    borderRadius: 6,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    marginBottom: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 3,
  },
  image: {
    width: '100%',
    height: 160,
    borderRadius: 0,
  },
  body: {
    padding: 12,
    gap: 9,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  badge: {
    width: 68,
    height: 18,
    borderRadius: 5,
  },
  titleLine: {
    height: 14,
    width: '80%',
  },
  subtitleLine: {
    height: 12,
    width: '55%',
  },
  priceLine: {
    height: 20,
    width: '38%',
  },
  btn: {
    flex: 1,
    height: 36,
    borderRadius: 9,
  },
})
