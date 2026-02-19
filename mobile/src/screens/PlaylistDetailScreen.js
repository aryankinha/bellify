import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
  Alert,
  TextInput,
  Dimensions,
  RefreshControl,
} from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import {
  getPlaylistById,
  removeSongFromPlaylist,
  deletePlaylist,
  renamePlaylist as apiRenamePlaylist,
} from '../services/playlistService';
import Toast from 'react-native-toast-message';
import { useAudio } from '../audio/AudioProvider';
import { useBottomOffset } from '../hooks/useBottomOffset';

const { width: SCREEN_W } = Dimensions.get('window');

// ── Playlist Song Row ─────────────────────────────────────────────
const PlaylistSongRow = React.memo(({ song, index, isEditing, onPlay, onRemove }) => (
  <TouchableOpacity
    style={rowStyles.container}
    onPress={() => !isEditing && onPlay()}
    activeOpacity={isEditing ? 1 : 0.6}
  >
    <Text style={rowStyles.index}>{index + 1}</Text>
    <Image source={song.thumbnail} style={rowStyles.thumb} contentFit="cover" />
    <View style={rowStyles.info}>
      <Text style={rowStyles.title} numberOfLines={1}>{song.title}</Text>
      <Text style={rowStyles.sub} numberOfLines={1}>{song.channelTitle}</Text>
    </View>
    {isEditing ? (
      <TouchableOpacity onPress={() => onRemove(song.videoId)} hitSlop={12} style={rowStyles.removeBtn}>
        <Ionicons name="remove-circle" size={24} color="#e74c3c" />
      </TouchableOpacity>
    ) : (
      <Text style={rowStyles.dur}>{song.duration || ''}</Text>
    )}
  </TouchableOpacity>
));

const rowStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  index: { color: '#888', fontSize: 14, width: 24, textAlign: 'center' },
  thumb: { width: 44, height: 44, borderRadius: 6, marginLeft: 10, backgroundColor: '#1a1a1a' },
  info: { flex: 1, marginLeft: 12, justifyContent: 'center' },
  title: { color: '#fff', fontSize: 14, fontWeight: '600' },
  sub: { color: '#888', fontSize: 12, marginTop: 2 },
  dur: { color: '#666', fontSize: 12, marginLeft: 8 },
  removeBtn: { padding: 6, marginLeft: 8 },
});

// ── Main Screen ───────────────────────────────────────────────────
const PlaylistDetailScreen = ({ route, navigation }) => {
  const { playlist } = route.params;
  const { playFromPlaylist, currentTrack, isPlaying } = useAudio();
  const bottomOffset = useBottomOffset();

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // edit mode
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const nameInputRef = useRef(null);

  // ── Data fetch ──────────────────────────────────────────────────
  const fetchDetails = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    else setRefreshing(true);

    const result = await getPlaylistById(playlist.id);
    if (result.success) {
      setDetails(result.data);
      setEditName(result.data.name);
    } else {
      Toast.show({ type: 'error', text1: 'Error', text2: result.message });
      if (!quiet) navigation.goBack();
    }
    setLoading(false);
    setRefreshing(false);
  }, [playlist.id]);

  useEffect(() => { fetchDetails(); }, [fetchDetails]);

  // refetch when returning from AddSongs screen
  useEffect(() => {
    const unsub = navigation.addListener('focus', () => {
      if (details) fetchDetails(true);
    });
    return unsub;
  }, [navigation, details]);

  // ── Edit actions ────────────────────────────────────────────────
  const enterEdit = () => {
    setIsEditing(true);
    setTimeout(() => nameInputRef.current?.focus(), 100);
  };

  const saveEdit = async () => {
    const trimmed = editName.trim();
    if (!trimmed) {
      Toast.show({ type: 'error', text1: 'Name cannot be empty' });
      return;
    }
    if (trimmed !== details.name) {
      const res = await apiRenamePlaylist(playlist.id, trimmed);
      if (res.success) {
        setDetails(prev => ({ ...prev, name: trimmed }));
        Toast.show({ type: 'success', text1: 'Playlist renamed' });
      } else {
        Toast.show({ type: 'error', text1: 'Rename failed', text2: res.message });
      }
    }
    setIsEditing(false);
  };

  const cancelEdit = () => {
    setEditName(details?.name || '');
    setIsEditing(false);
  };

  const handleRemoveSong = async (videoId) => {
    // Optimistic
    setDetails(prev => ({
      ...prev,
      songs: prev.songs.filter(s => s.videoId !== videoId),
    }));

    const res = await removeSongFromPlaylist(playlist.id, videoId);
    if (!res.success) {
      fetchDetails(true); // revert
      Toast.show({ type: 'error', text1: 'Remove failed' });
    }
  };

  const handleDelete = () => {
    Alert.alert('Delete Playlist', `Delete "${details?.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const res = await deletePlaylist(playlist.id);
          if (res.success) {
            Toast.show({ type: 'success', text1: 'Playlist deleted' });
            navigation.goBack();
          } else {
            Toast.show({ type: 'error', text1: 'Delete failed' });
          }
        },
      },
    ]);
  };

  // ── Playback ────────────────────────────────────────────────────
  const playSongAtIndex = useCallback(
    (index) => {
      if (details?.songs?.length) {
        playFromPlaylist(details.songs, details.songs[index], playlist.id);
      }
    },
    [details, playFromPlaylist, playlist.id]
  );

  const playAll = () => playSongAtIndex(0);

  // ── Renderers ───────────────────────────────────────────────────
  const renderSong = useCallback(
    ({ item, index }) => (
      <PlaylistSongRow
        song={item}
        index={index}
        isEditing={isEditing}
        onPlay={() => playSongAtIndex(index)}
        onRemove={handleRemoveSong}
      />
    ),
    [isEditing, playSongAtIndex, handleRemoveSong]
  );

  const keyExtractor = useCallback(item => item.videoId, []);

  // ── Header component for FlatList ───────────────────────────────
  const ListHeader = () => {
    const songCount = details?.songs?.length || 0;
    // Use first 4 thumbnails for mosaic, or fallback
    const thumbs = (details?.songs || []).slice(0, 4).map(s => s.thumbnail);

    return (
      <View style={styles.headerSection}>
        {/* Mosaic or gradient placeholder */}
        <View style={styles.artworkContainer}>
          {thumbs.length >= 4 ? (
            <View style={styles.mosaic}>
              {thumbs.map((t, i) => (
                <Image key={i} source={t} style={styles.mosaicTile} contentFit="cover" />
              ))}
            </View>
          ) : thumbs.length > 0 ? (
            <Image source={thumbs[0]} style={styles.singleArt} contentFit="cover" />
          ) : (
            <View style={[styles.singleArt, styles.artPlaceholder]}>
              <Ionicons name="musical-notes" size={48} color="#555" />
            </View>
          )}
        </View>

        {/* Name (editable) */}
        {isEditing ? (
          <TextInput
            ref={nameInputRef}
            style={styles.nameInput}
            value={editName}
            onChangeText={setEditName}
            maxLength={100}
            selectionColor="#1DB954"
            returnKeyType="done"
            onSubmitEditing={saveEdit}
          />
        ) : (
          <Text style={styles.playlistName}>{details?.name}</Text>
        )}

        <Text style={styles.songCount}>
          {songCount} {songCount === 1 ? 'song' : 'songs'}
        </Text>

        {/* Action row */}
        <View style={styles.actionRow}>
          {isEditing ? (
            <>
              <TouchableOpacity style={styles.actionBtn} onPress={cancelEdit}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, styles.saveBtnBg]} onPress={saveEdit}>
                <Text style={styles.saveText}>Save</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity
                style={styles.addSongsBtn}
                onPress={() => navigation.navigate('AddSongsToPlaylist', {
                  playlistId: playlist.id,
                  existingVideoIds: (details?.songs || []).map(s => s.videoId),
                })}
              >
                <Ionicons name="add" size={20} color="#fff" />
                <Text style={styles.addSongsText}>Add Songs</Text>
              </TouchableOpacity>

              {songCount > 0 && (
                <TouchableOpacity style={styles.playAllBtn} onPress={playAll}>
                  <Ionicons name="play" size={20} color="#000" />
                  <Text style={styles.playAllText}>Play All</Text>
                </TouchableOpacity>
              )}
            </>
          )}
        </View>
      </View>
    );
  };

  // ── Loading state ───────────────────────────────────────────────
  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#1DB954" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>

        <View style={styles.topBarRight}>
          {!isEditing && (
            <>
              <TouchableOpacity onPress={enterEdit} hitSlop={12} style={styles.topBarIcon}>
                <Ionicons name="pencil" size={20} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity onPress={handleDelete} hitSlop={12} style={styles.topBarIcon}>
                <Ionicons name="trash-outline" size={20} color="#fff" />
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>

      <FlatList
        data={details?.songs || []}
        keyExtractor={keyExtractor}
        renderItem={renderSong}
        ListHeaderComponent={ListHeader}
        contentContainerStyle={{ paddingBottom: bottomOffset }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => fetchDetails(true)} tintColor="#1DB954" />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="musical-notes-outline" size={48} color="#555" />
            <Text style={styles.emptyText}>No songs yet</Text>
            <Text style={styles.emptySubtext}>Tap "Add Songs" to get started</Text>
          </View>
        }
        initialNumToRender={12}
        maxToRenderPerBatch={15}
        removeClippedSubviews
      />
    </SafeAreaView>
  );
};

const ART_SIZE = SCREEN_W * 0.45;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },

  // top bar
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  topBarRight: { flexDirection: 'row', alignItems: 'center' },
  topBarIcon: { marginLeft: 18 },

  // header section
  headerSection: { alignItems: 'center', paddingBottom: 20, paddingTop: 4 },
  artworkContainer: { marginBottom: 16 },
  mosaic: {
    width: ART_SIZE,
    height: ART_SIZE,
    borderRadius: 8,
    overflow: 'hidden',
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  mosaicTile: { width: '50%', height: '50%' },
  singleArt: { width: ART_SIZE, height: ART_SIZE, borderRadius: 8 },
  artPlaceholder: {
    backgroundColor: '#1a1a1a',
    justifyContent: 'center',
    alignItems: 'center',
  },

  playlistName: { color: '#fff', fontSize: 22, fontWeight: 'bold', textAlign: 'center', paddingHorizontal: 24 },
  nameInput: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    borderBottomWidth: 2,
    borderBottomColor: '#1DB954',
    paddingBottom: 4,
    minWidth: 180,
  },
  songCount: { color: '#888', fontSize: 13, marginTop: 6 },

  // action row
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    gap: 12,
  },
  addSongsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#444',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  addSongsText: { color: '#fff', fontSize: 14, fontWeight: '600', marginLeft: 6 },
  playAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1DB954',
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  playAllText: { color: '#000', fontSize: 14, fontWeight: '700', marginLeft: 6 },

  // edit buttons
  actionBtn: { paddingHorizontal: 20, paddingVertical: 8, borderRadius: 20 },
  saveBtnBg: { backgroundColor: '#1DB954' },
  cancelText: { color: '#aaa', fontSize: 14, fontWeight: '600' },
  saveText: { color: '#000', fontSize: 14, fontWeight: '700' },

  // list
  listContent: {
    // paddingBottom is now dynamic via useBottomOffset
  },

  // empty
  emptyContainer: { alignItems: 'center', marginTop: 40 },
  emptyText: { color: '#aaa', fontSize: 16, fontWeight: '600', marginTop: 12 },
  emptySubtext: { color: '#666', fontSize: 13, marginTop: 4 },
});

export default PlaylistDetailScreen;
