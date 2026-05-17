/*
 * Notes tab — free-form text notepad.
 *
 * Auto-saves to SQLite 500 ms after the user stops typing.
 * Single text blob stored under the "notes" key in the kv store.
 */

import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { storage } from '@/services/storage';

export default function NotesScreen() {
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loaded = useRef(false);

  useFocusEffect(
    useCallback(() => {
      storage.getNotes().then(saved => {
        setText(saved);
        loaded.current = true;
      });
      return () => {
        loaded.current = false;
      };
    }, []),
  );

  const handleChange = (value: string) => {
    setText(value);
    if (!loaded.current) return;
    setStatus('saving');
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      await storage.saveNotes(value);
      setStatus('saved');
      setTimeout(() => setStatus('idle'), 1500);
    }, 500);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Notes</Text>
        {status === 'saving' && <ActivityIndicator size="small" color="#8E8E93" />}
        {status === 'saved' && <Text style={styles.savedLabel}>Enregistré</Text>}
      </View>
      <TextInput
        style={styles.input}
        multiline
        value={text}
        onChangeText={handleChange}
        placeholder="Écris tout ce que tu veux…"
        placeholderTextColor="#C7C7CC"
        textAlignVertical="top"
        autoCorrect
        scrollEnabled
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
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
  savedLabel: {
    fontSize: 13,
    color: '#8E8E93',
    fontWeight: '500',
  },
  input: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 24,
    fontSize: 16,
    lineHeight: 26,
    color: '#1C1C1E',
    backgroundColor: '#F5F5F7',
  },
});
