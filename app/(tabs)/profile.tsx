/*
 * Profile tab — link external platform accounts.
 *
 * Each platform stores a username (URL auto-constructed) or a direct URL.
 * Tapping a configured platform opens the wishlist in the system browser.
 * Data is stored locally in SQLite under "platform_accounts".
 */

import { useCallback, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { storage } from '@/services/storage';

interface ProfilePlatform {
  id: string;
  name: string;
  color: string;
  bgColor: string;
  icon: keyof typeof Ionicons.glyphMap;
  inputMode: 'username' | 'url';
  placeholder: string;
  hint: string;
  buildUrl: (value: string) => string;
  defaultUrl?: string;
}

const PROFILE_PLATFORMS: ProfilePlatform[] = [
  {
    id: 'discogs',
    name: 'Discogs',
    color: '#333333',
    bgColor: '#F0F0F0',
    icon: 'disc',
    inputMode: 'username',
    placeholder: 'ton_pseudo',
    hint: 'Ton pseudo Discogs',
    buildUrl: u => `https://www.discogs.com/${u}/wantlist`,
  },
  {
    id: 'vinted',
    name: 'Vinted',
    color: '#09B1BA',
    bgColor: '#F0FAFA',
    icon: 'shirt',
    inputMode: 'username',
    placeholder: 'ton_pseudo',
    hint: 'Ton pseudo Vinted',
    buildUrl: u => `https://www.vinted.fr/member/${u}/favoris`,
  },
  {
    id: 'ebay',
    name: 'eBay',
    color: '#E53238',
    bgColor: '#FFF0F0',
    icon: 'bag-handle',
    inputMode: 'url',
    placeholder: 'https://www.ebay.fr/mys/watchlist',
    hint: "URL de ta liste de suivi eBay (optionnel)",
    buildUrl: u => u,
    defaultUrl: 'https://www.ebay.fr/mys/watchlist',
  },
  {
    id: 'leboncoin',
    name: 'Leboncoin',
    color: '#FF6E14',
    bgColor: '#FFF4EE',
    icon: 'pricetag',
    inputMode: 'url',
    placeholder: 'https://www.leboncoin.fr/favoris',
    hint: 'URL de tes favoris Leboncoin (optionnel)',
    buildUrl: u => u,
    defaultUrl: 'https://www.leboncoin.fr/favoris',
  },
  {
    id: 'cardmarket',
    name: 'CardMarket',
    color: '#003B6B',
    bgColor: '#EEF4FF',
    icon: 'albums',
    inputMode: 'url',
    placeholder: 'https://www.cardmarket.com/en/…/Wants/…',
    hint: "URL de ta wantlist CardMarket",
    buildUrl: u => u,
  },
  {
    id: 'amazon',
    name: 'Amazon',
    color: '#FF9900',
    bgColor: '#FFFBF0',
    icon: 'storefront',
    inputMode: 'url',
    placeholder: 'https://www.amazon.fr/hz/wishlist/…',
    hint: 'URL de ta wishlist Amazon',
    buildUrl: u => u,
  },
];

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const [accounts, setAccounts] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftValue, setDraftValue] = useState('');
  const listRef = useRef<FlatList>(null);

  useFocusEffect(
    useCallback(() => {
      storage.getPlatformAccounts().then(setAccounts);
    }, []),
  );

  const openPlatform = (platform: ProfilePlatform) => {
    const value = accounts[platform.id];
    let url = value ? platform.buildUrl(value) : platform.defaultUrl;
    if (!url) {
      Alert.alert('Compte non configuré', `Entre ton ${platform.inputMode === 'username' ? 'pseudo' : 'URL'} ${platform.name} d'abord.`);
      return;
    }
    // Ensure the URL has a protocol — Android rejects bare URLs
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = `https://${url}`;
    }
    Linking.openURL(url);
  };

  const startEdit = (platform: ProfilePlatform) => {
    setDraftValue(accounts[platform.id] ?? '');
    setEditingId(platform.id);
    const idx = PROFILE_PLATFORMS.findIndex(p => p.id === platform.id);
    // Scroll to the edited item so the keyboard doesn't hide it
    setTimeout(() => {
      listRef.current?.scrollToIndex({ index: idx, animated: true, viewOffset: 80 });
    }, 100);
  };

  const saveEdit = async (platform: ProfilePlatform) => {
    await storage.savePlatformAccount(platform.id, draftValue);
    setAccounts(prev => {
      const next = { ...prev };
      if (draftValue.trim()) next[platform.id] = draftValue.trim();
      else delete next[platform.id];
      return next;
    });
    setEditingId(null);
  };

  const renderItem = ({ item: platform }: { item: ProfilePlatform }) => {
    const isEditing = editingId === platform.id;
    const savedValue = accounts[platform.id];
    const isConfigured = !!savedValue;
    const canOpen = isConfigured || !!platform.defaultUrl;

    return (
      <View style={styles.card}>
        <View style={styles.cardRow}>
          {/* Icon badge */}
          <View style={[styles.iconBadge, { backgroundColor: platform.bgColor }]}>
            <Ionicons name={platform.icon} size={20} color={platform.color} />
          </View>

          {/* Name + status */}
          <View style={styles.cardInfo}>
            <Text style={styles.platformName}>{platform.name}</Text>
            {isConfigured ? (
              <Text style={styles.configuredValue} numberOfLines={1}>
                {savedValue}
              </Text>
            ) : (
              <Text style={styles.unconfiguredLabel}>
                {platform.defaultUrl ? 'Tap pour ouvrir' : 'Non configuré'}
              </Text>
            )}
          </View>

          {/* Action buttons */}
          <View style={styles.cardActions}>
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={() => startEdit(platform)}
            >
              <Ionicons name="pencil" size={16} color="#8E8E93" />
            </TouchableOpacity>
            {canOpen && (
              <TouchableOpacity
                style={[styles.iconBtn, styles.openBtn, { backgroundColor: platform.color }]}
                onPress={() => openPlatform(platform)}
              >
                <Ionicons name="open-outline" size={15} color="#fff" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Inline editor */}
        {isEditing && (
          <View style={styles.editor}>
            <Text style={styles.hint}>{platform.hint}</Text>
            <TextInput
              style={styles.textInput}
              value={draftValue}
              onChangeText={setDraftValue}
              placeholder={platform.placeholder}
              placeholderTextColor="#C7C7CC"
              autoCapitalize="none"
              autoCorrect={false}
              autoFocus
              keyboardType={platform.inputMode === 'url' ? 'url' : 'default'}
            />
            <View style={styles.editorActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setEditingId(null)}
              >
                <Text style={styles.cancelBtnText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveBtn, { backgroundColor: platform.color }]}
                onPress={() => saveEdit(platform)}
              >
                <Text style={styles.saveBtnText}>Enregistrer</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Profil</Text>
        <Text style={styles.subtitle}>Tes comptes sur les plateformes</Text>
      </View>
      <FlatList
        ref={listRef}
        data={PROFILE_PLATFORMS}
        keyExtractor={p => p.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        onScrollToIndexFailed={() => {}}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F7',
  },
  header: {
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
  list: {
    paddingHorizontal: 16,
    paddingBottom: 32,
    gap: 10,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    overflow: 'hidden',
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  iconBadge: {
    width: 42,
    height: 42,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  cardInfo: {
    flex: 1,
    gap: 2,
  },
  platformName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1C1C1E',
  },
  configuredValue: {
    fontSize: 12,
    color: '#8E8E93',
    fontWeight: '500',
  },
  unconfiguredLabel: {
    fontSize: 12,
    color: '#C7C7CC',
    fontWeight: '500',
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#F5F5F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  openBtn: {
    backgroundColor: '#1C1C1E',
  },
  editor: {
    borderTopWidth: 1,
    borderTopColor: '#E5E5EA',
    padding: 14,
    gap: 10,
  },
  hint: {
    fontSize: 12,
    color: '#8E8E93',
    fontWeight: '500',
  },
  textInput: {
    backgroundColor: '#F5F5F7',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#1C1C1E',
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  editorActions: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'flex-end',
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: '#F5F5F7',
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#8E8E93',
  },
  saveBtn: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 8,
  },
  saveBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#fff',
  },
});
