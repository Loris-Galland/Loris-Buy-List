/*
 * Compact tappable button that deep-links to an external platform's search
 * page with the current query pre-filled.
 * Used in the Discover tab's results footer (PlatformLinksFooter).
 */

import { Linking, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Platform } from '@/constants/PLATFORMS';

interface Props {
  platform: Platform;
  query: string;
}

export default function PlatformButton({ platform, query }: Props) {
  const handlePress = () => {
    Linking.openURL(platform.searchUrl(query)).catch(() => {});
  };

  return (
    <TouchableOpacity
      style={[styles.btn, { backgroundColor: platform.bgColor, borderColor: platform.color + '35' }]}
      onPress={handlePress}
      activeOpacity={0.75}
    >
      <Text style={[styles.name, { color: platform.color }]} numberOfLines={1}>
        {platform.name}
      </Text>
      <Ionicons name="open-outline" size={12} color={platform.color} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    margin: 4,
    gap: 4,
  },
  name: {
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
  },
});
