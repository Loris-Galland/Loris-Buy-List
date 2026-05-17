import { useEffect } from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Tabs } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated'

type IconName = React.ComponentProps<typeof Ionicons>['name']

const TAB_CONFIGS: Record<string, { icon: IconName; activeIcon: IconName; label: string }> = {
  index:    { icon: 'home-outline',     activeIcon: 'home',     label: 'Home' },
  discover: { icon: 'search-outline',   activeIcon: 'search',   label: 'Discover' },
  lists:    { icon: 'bookmark-outline', activeIcon: 'bookmark', label: 'Lists' },
  notes:    { icon: 'create-outline',   activeIcon: 'create',   label: 'Notes' },
  profile:  { icon: 'person-outline',   activeIcon: 'person',   label: 'Profile' },
}

interface TabButtonProps {
  routeName: string
  isActive: boolean
  onPress: () => void
  onLongPress: () => void
}

function AnimatedTabButton({ routeName, isActive, onPress, onLongPress }: TabButtonProps) {
  const cfg = TAB_CONFIGS[routeName] ?? TAB_CONFIGS.index

  const scale = useSharedValue(1)
  const pillOpacity = useSharedValue(isActive ? 1 : 0)
  const pillScale = useSharedValue(isActive ? 1 : 0.8)

  useEffect(() => {
    // pillOpacity and pillScale are stable refs (Reanimated guarantee) — safe in deps
    pillOpacity.value = withSpring(isActive ? 1 : 0, { damping: 20, stiffness: 180 })
    pillScale.value = withSpring(isActive ? 1 : 0.8, { damping: 16, stiffness: 200 })
  }, [isActive, pillOpacity, pillScale])

  const iconWrapStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }))

  const pillStyle = useAnimatedStyle(() => ({
    opacity: pillOpacity.value,
    transform: [{ scale: pillScale.value }],
  }))

  return (
    <TouchableOpacity
      style={tabStyles.tab}
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={() => {
        scale.value = withSpring(0.88, { damping: 12, stiffness: 350 })
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 10, stiffness: 200 })
      }}
      activeOpacity={1}
      accessibilityRole="tab"
      accessibilityLabel={cfg.label}
      accessibilityState={{ selected: isActive }}
    >
      <Animated.View style={[tabStyles.iconWrap, iconWrapStyle]}>
        <Animated.View style={[tabStyles.pill, pillStyle]} />
        <Ionicons
          name={isActive ? cfg.activeIcon : cfg.icon}
          size={22}
          color={isActive ? '#1C1C1E' : '#C7C7CC'}
        />
      </Animated.View>
      <Text style={[tabStyles.label, isActive && tabStyles.labelActive]}>
        {cfg.label}
      </Text>
    </TouchableOpacity>
  )
}

function CustomTabBar({ state, descriptors, navigation }: any) {
  const insets = useSafeAreaInsets()

  return (
    <View style={[tabStyles.container, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {(state.routes as any[]).map((route, index) => {
        const isFocused = state.index === index

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          })
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name)
          }
        }

        const onLongPress = () => {
          navigation.emit({ type: 'tabLongPress', target: route.key })
        }

        return (
          <AnimatedTabButton
            key={route.key}
            routeName={route.name}
            isActive={isFocused}
            onPress={onPress}
            onLongPress={onLongPress}
          />
        )
      })}
    </View>
  )
}

const tabStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E5E5EA',
    paddingTop: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 16,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
    paddingVertical: 4,
  },
  iconWrap: {
    width: 44,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    position: 'absolute',
    width: 44,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#F2F2F7',
  },
  label: {
    fontSize: 10,
    fontWeight: '600',
    color: '#C7C7CC',
    letterSpacing: 0.1,
  },
  labelActive: {
    color: '#1C1C1E',
    fontWeight: '700',
  },
})

export default function TabLayout() {
  return (
    <Tabs
      tabBar={props => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="discover" />
      <Tabs.Screen name="lists" />
      <Tabs.Screen name="notes" />
      <Tabs.Screen name="profile" />
    </Tabs>
  )
}
