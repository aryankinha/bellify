import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLibrary } from '../context/LibraryContext';
import { bulkAddSongsToPlaylist } from '../services/playlistService';
import Toast from 'react-native-toast-message';
import { useBottomOffset } from '../hooks/useBottomOffset';
import { useActionButtonOffset } from '../hooks/useActionButtonOffset';

// ── Selectable row ────────────────────────────────────────────────
const SongSelectRow = React.memo(({ song, selected, onToggle }) => (
  <TouchableOpacity style={rowStyles.container} onPress={() => onToggle(song.videoId)} activeOpacity={0.6}>
    <Image source={song.thumbnail} style={rowStyles.thumb} contentFit="cover" />
    <View style={rowStyles.info}>
      <Text style={rowStyles.title} numberOfLines={1}>{song.title}</Text>
      <Text style={rowStyles.sub} numberOfLines={1}>{song.channelTitle}</Text>
    </View>
    <View style={[rowStyles.check, selected && rowStyles.checkActive]}>
      {selected && <Ionicons name="checkmark" size={16} color="#000" />}
    </View>
  </TouchableOpacity>
));
SongSelectRow.displayName = 'SongSelectRow';

const rowStyles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 16 },
  thumb: { width: 44, height: 44, borderRadius: 6, backgroundColor: '#1a1a1a' },
  info: { flex: 1, marginLeft: 12 },
  title: { color: '#fff', fontSize: 14, fontWeight: '600' },
  sub: { color: '#888', fontSize: 12, marginTop: 2 },
  check: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#555',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
  checkActive: { backgroundColor: '#1DB954', borderColor: '#1DB954' },
});

// ── Main Screen ───────────────────────────────────────────────────
const AddSongsToPlaylistScreen = ({ route, navigation }) => {
  const { playlistId, existingVideoIds = [] } = route.params;
  const { librarySongs, loading: libLoading, fetchLibrary } = useLibrary();
  const bottomOffset = useBottomOffset();
  const actionButtonOffset = useActionButtonOffset();

  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(new Set());
  const [saving, setSaving] = useState(false);

  // Ensure library is loaded
  useEffect(() => {
    if (librarySongs.length === 0) fetchLibrary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Filter: remove songs already in playlist, then apply search
  const existingSet = useMemo(() => new Set(existingVideoIds), [existingVideoIds]);

  const filteredSongs = useMemo(() => {
    let songs = librarySongs.filter(s => !existingSet.has(s.videoId));
    if (search.trim()) {
      const q = search.toLowerCase();
      songs = songs.filter(
        s => s.title?.toLowerCase().includes(q) || s.channelTitle?.toLowerCase().includes(q)
      );
    }
    return songs;
  }, [librarySongs, existingSet, search]);

  const toggleSelect = useCallback((videoId) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(videoId)) next.delete(videoId);
      else next.add(videoId);
      return next;
    });
  }, []);

  const handleConfirm = async () => {
    if (selected.size === 0) return;
    setSaving(true);
    const res = await bulkAddSongsToPlaylist(playlistId, Array.from(selected));
    setSaving(false);

    if (res.success) {
      Toast.show({ type: 'success', text1: `${res.data?.added || selected.size} song(s) added` });
      navigation.goBack();
    } else {
      Toast.show({ type: 'error', text1: 'Failed to add songs', text2: res.message });
    }
  };

  const renderItem = useCallback(
    ({ item }) => (
      <SongSelectRow song={item} selected={selected.has(item.videoId)} onToggle={toggleSelect} />
    ),
    [selected, toggleSelect]
  );

  const keyExtractor = useCallback(item => item.videoId, []);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12}>
          <Ionicons name="close" size={26} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Add Songs</Text>
        <View style={{ width: 26 }} />
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color="#888" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search your library"
          placeholderTextColor="#666"
          value={search}
          onChangeText={setSearch}
          autoCorrect={false}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={18} color="#666" />
          </TouchableOpacity>
        )}
      </View>

      {/* Selection badge */}
      {selected.size > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{selected.size} selected</Text>
        </View>
      )}

      {/* Song list */}
      {libLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#1DB954" />
        </View>
      ) : (
        <FlatList
          data={filteredSongs}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          keyboardDismissMode="on-drag"
          ListEmptyComponent={
            <View style={styles.center}>
              <Ionicons name="disc-outline" size={48} color="#555" />
              <Text style={styles.emptyText}>
                {search ? 'No matching songs' : 'All library songs are already in this playlist'}
              </Text>
            </View>
          }
          initialNumToRender={15}
          maxToRenderPerBatch={20}
          removeClippedSubviews
        />
      )}

      {/* Confirm button (sticky bottom) */}
      {selected.size > 0 && (
        <View style={[styles.bottomBar, { bottom: actionButtonOffset }]}>
          <TouchableOpacity
            style={[styles.confirmBtn, saving && { opacity: 0.6 }]}
            onPress={handleConfirm}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator size="small" color="#000" />
            ) : (
              <Text style={styles.confirmText}>
                Add {selected.size} Song{selected.size > 1 ? 's' : ''}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  topTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },

  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    marginHorizontal: 16,
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 40,
    marginBottom: 6,
  },
  searchInput: { flex: 1, color: '#fff', fontSize: 15, marginLeft: 8 },

  badge: { alignItems: 'center', paddingVertical: 6 },
  badgeText: { color: '#1DB954', fontSize: 13, fontWeight: '600' },

  center: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 40 },
  emptyText: { color: '#888', fontSize: 14, marginTop: 12, textAlign: 'center', paddingHorizontal: 40 },

  listContent: { paddingBottom: 180 },

  bottomBar: {
    position: 'absolute',
    // bottom is set dynamically via useActionButtonOffset()
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: 'rgba(0,0,0,0.95)',
  },
  confirmBtn: {
    backgroundColor: '#1DB954',
    borderRadius: 24,
    paddingVertical: 14,
    alignItems: 'center',
  },
  confirmText: { color: '#000', fontSize: 16, fontWeight: '700' },
});

export default AddSongsToPlaylistScreen;
