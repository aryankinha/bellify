import React, { useState, useEffect, useCallback } from 'react';
import { useAudio } from '../audio/AudioProvider';
import { useLibrary } from '../context/LibraryContext';
import {
  View,
  Text,
  TextInput,
  FlatList,
  SectionList,
  ActivityIndicator,
  StyleSheet,
  Pressable,
  Modal,
  Keyboard,
  TouchableWithoutFeedback,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import LibraryTabs from '../components/library/LibraryTabs';
import SongItem from '../components/library/SongItem';
import PlaylistItem from '../components/library/PlaylistItem';
import RecentCard from '../components/library/RecentCard';
import ArtistSectionHeader from '../components/library/ArtistSectionHeader';
import { getLibraryOverview } from '../services/libraryService';
import { createPlaylist, addSongToPlaylist } from '../services/playlistService';
import { useFocusEffect } from '@react-navigation/native';
import { useBottomOffset } from '../hooks/useBottomOffset';
import { getUserProfile } from '../services/authService';
import { refreshEvents, EVENTS } from '../utils/refreshEvents';

// ── Theme Colors ──
const COLORS = {
  bg: '#000',
  surface: '#121212',
  card: '#1a1a1a',
  accent: '#1DB954',
  textPrimary: '#fff',
  textSecondary: '#b3b3b3',
  textMuted: '#888',
  border: '#282828',
};

/**
 * Get the first letter of a name for the avatar.
 */
const getInitial = (name) => {
  if (!name || typeof name !== 'string') return '?';
  return name.trim().charAt(0).toUpperCase();
};

const LibraryScreen = ({ navigation }) => {
  const { playFromLibrary, setQueue } = useAudio();
  const { removeFromLibrary, fetchLibrary, refreshing } = useLibrary();
  const bottomOffset = useBottomOffset();

  // ── Data state ──
  const [activeTab, setActiveTab] = useState('recents');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState('');

  // Overview data from API
  const [recentSong, setRecentSong] = useState(null);
  const [recentlyPlayed, setRecentlyPlayed] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [artistsGrouped, setArtistsGrouped] = useState([]);
  const [allSongs, setAllSongs] = useState([]);

  // Filtered songs for search
  const [displaySongs, setDisplaySongs] = useState([]);

  // ── Modals ──
  const [isCreatePlaylistVisible, setCreatePlaylistVisible] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [isAddToPlaylistVisible, setAddToPlaylistVisible] = useState(false);
  const [selectedSongToAdd, setSelectedSongToAdd] = useState(null);

  // ── Fetch overview data ──
  const fetchOverview = useCallback(async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    try {
      const result = await getLibraryOverview();
      if (result.success && result.data) {
        const d = result.data;
        setRecentSong(d.recentSong || null);
        setRecentlyPlayed(d.recentlyPlayed || []);
        setPlaylists(d.playlists || []);
        setArtistsGrouped(d.artistsGrouped || []);
        setAllSongs(d.allSongs || []);
        setDisplaySongs(d.allSongs || []);
      }
    } catch (_error) {
      console.error('[Library] Overview fetch failed:', _error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch user name for header avatar
  useEffect(() => {
    const loadUser = async () => {
      try {
        const result = await getUserProfile();
        if (result.success && result.data) {
          setUserName(result.data.name || '');
        }
      } catch (_e) { /* silent */ }
    };
    loadUser();
  }, []);

  // Initial load
  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  // Refetch when a song is downloaded anywhere in the app
  useEffect(() => {
    const unsub = refreshEvents.on(EVENTS.SONG_DOWNLOADED, () => {
      fetchOverview(true);
      fetchLibrary(true);
    });
    return unsub;
  }, [fetchOverview, fetchLibrary]);

  // Refresh on focus
  useFocusEffect(
    useCallback(() => {
      fetchOverview(true);
    }, [fetchOverview])
  );

  // Local search filter for Songs tab
  useEffect(() => {
    if (searchQuery.length > 0) {
      const lower = searchQuery.toLowerCase();
      setDisplaySongs(
        allSongs.filter(
          (s) =>
            s.title.toLowerCase().includes(lower) ||
            (s.channelTitle && s.channelTitle.toLowerCase().includes(lower))
        )
      );
    } else {
      setDisplaySongs(allSongs);
    }
  }, [searchQuery, allSongs]);

  const onRefresh = useCallback(() => {
    fetchLibrary(true);
    fetchOverview(true);
  }, [fetchLibrary, fetchOverview]);

  // ── Handlers ──
  const handleRemoveSong = (videoId) => {
    removeFromLibrary(videoId);
    setAllSongs((prev) => prev.filter((s) => s.videoId !== videoId));
    Toast.show({ type: 'success', text1: 'Removed', text2: 'Song removed from library' });
  };

  const handleCreatePlaylist = async () => {
    const name = newPlaylistName.trim();
    if (!name) return;

    const result = await createPlaylist(name);
    if (result.success) {
      setCreatePlaylistVisible(false);
      setNewPlaylistName('');
      fetchOverview(true);
      Toast.show({ type: 'success', text1: 'Playlist Created' });
    } else {
      Toast.show({ type: 'error', text1: 'Error', text2: result.message });
    }
  };

  const openAddToPlaylist = (song) => {
    setSelectedSongToAdd(song);
    setAddToPlaylistVisible(true);
  };

  const handlePlaylistSelect = async (playlistId) => {
    if (!selectedSongToAdd) return;
    const result = await addSongToPlaylist(playlistId, selectedSongToAdd.videoId);
    setAddToPlaylistVisible(false);
    setSelectedSongToAdd(null);

    if (result.success) {
      Toast.show({ type: 'success', text1: 'Added to Playlist' });
    } else {
      Toast.show({ type: 'error', text1: 'Failed', text2: result.message || 'Could not add' });
    }
  };

  const handlePlaySong = (song) => {
    playFromLibrary(song);
  };

  // ══════════════════════════════════════
  // Tab Content Renderers
  // ══════════════════════════════════════

  const renderRecentsTab = () => (
    <FlatList
      data={recentlyPlayed}
      keyExtractor={(item) => `recent-${item.videoId}`}
      ListHeaderComponent={
        recentSong ? (
          <RecentCard
            song={recentSong}
            onPress={(song) => handlePlaySong(song)}
          />
        ) : null
      }
      renderItem={({ item }) => (
        <SongItem
          song={item}
          onAddToPlaylist={openAddToPlaylist}
          onPress={() => handlePlaySong(item)}
        />
      )}
      contentContainerStyle={[styles.listContent, { paddingBottom: bottomOffset }]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.accent} />
      }
      ListEmptyComponent={
        !loading && (
          <View style={styles.emptyContainer}>
            <Ionicons name="time-outline" size={48} color={COLORS.border} />
            <Text style={styles.emptyTitle}>No recent plays</Text>
            <Text style={styles.emptySubtitle}>Songs you play will appear here</Text>
          </View>
        )
      }
    />
  );

  const renderPlaylistsTab = () => (
    <FlatList
      data={playlists}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={
        <Pressable style={styles.createButton} onPress={() => setCreatePlaylistVisible(true)}>
          <View style={styles.createIcon}>
            <Ionicons name="add" size={24} color={COLORS.textPrimary} />
          </View>
          <Text style={styles.createText}>Create Playlist</Text>
        </Pressable>
      }
      renderItem={({ item }) => (
        <PlaylistItem
          playlist={item}
          onPress={(p) => navigation.navigate('PlaylistDetail', { playlist: p })}
        />
      )}
      contentContainerStyle={[styles.listContent, { paddingBottom: bottomOffset }]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.accent} />
      }
      ListEmptyComponent={
        !loading && (
          <View style={styles.emptyContainer}>
            <Ionicons name="musical-notes-outline" size={48} color={COLORS.border} />
            <Text style={styles.emptyTitle}>No playlists yet</Text>
            <Text style={styles.emptySubtitle}>Tap + to create your first playlist</Text>
          </View>
        )
      }
    />
  );

  const renderArtistsTab = () => (
    <SectionList
      sections={artistsGrouped}
      keyExtractor={(item, index) => `artist-${item.videoId}-${index}`}
      renderSectionHeader={({ section }) => (
        <ArtistSectionHeader title={section.title} />
      )}
      renderItem={({ item, section }) => (
        <SongItem
          song={item}
          onAddToPlaylist={openAddToPlaylist}
          onPress={() => {
            const idx = section.data.findIndex(s => s.videoId === item.videoId);
            setQueue(section.data, idx !== -1 ? idx : 0, 'artist', section.title);
          }}
        />
      )}
      contentContainerStyle={[styles.listContent, { paddingBottom: bottomOffset }]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.accent} />
      }
      stickySectionHeadersEnabled
      ListEmptyComponent={
        !loading && (
          <View style={styles.emptyContainer}>
            <Ionicons name="people-outline" size={48} color={COLORS.border} />
            <Text style={styles.emptyTitle}>No artists</Text>
            <Text style={styles.emptySubtitle}>Add songs to see artists here</Text>
          </View>
        )
      }
    />
  );

  const renderSongsTab = () => (
    <FlatList
      data={displaySongs}
      keyExtractor={(item) => item.videoId}
      renderItem={({ item }) => (
        <SongItem
          song={item}
          onRemove={handleRemoveSong}
          onAddToPlaylist={openAddToPlaylist}
          onPress={() => handlePlaySong(item)}
        />
      )}
      contentContainerStyle={[styles.listContent, { paddingBottom: bottomOffset }]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.accent} />
      }
      ListEmptyComponent={
        !loading && (
          <View style={styles.emptyContainer}>
            <Ionicons name="disc-outline" size={48} color={COLORS.border} />
            <Text style={styles.emptyTitle}>
              {searchQuery ? 'No results found' : 'Your library is empty'}
            </Text>
            <Text style={styles.emptySubtitle}>
              {searchQuery ? 'Try a different search' : 'Search and save songs to build your library'}
            </Text>
          </View>
        )
      }
    />
  );

  const renderTabContent = () => {
    if (loading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color={COLORS.accent} size="large" />
        </View>
      );
    }

    switch (activeTab) {
      case 'recents':
        return renderRecentsTab();
      case 'playlists':
        return renderPlaylistsTab();
      case 'artists':
        return renderArtistsTab();
      case 'songs':
        return renderSongsTab();
      default:
        return null;
    }
  };

  // ══════════════════════════════════════
  // Modals
  // ══════════════════════════════════════

  const renderCreatePlaylistModal = () => (
    <Modal
      transparent
      visible={isCreatePlaylistVisible}
      animationType="fade"
      onRequestClose={() => setCreatePlaylistVisible(false)}
    >
      <TouchableWithoutFeedback onPress={() => setCreatePlaylistVisible(false)}>
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>New Playlist</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Playlist name"
                placeholderTextColor={COLORS.textMuted}
                value={newPlaylistName}
                onChangeText={setNewPlaylistName}
                autoFocus
              />
              <View style={styles.modalButtons}>
                <Pressable
                  style={styles.modalButtonCancel}
                  onPress={() => setCreatePlaylistVisible(false)}
                >
                  <Text style={styles.modalButtonText}>Cancel</Text>
                </Pressable>
                <Pressable style={styles.modalButtonCreate} onPress={handleCreatePlaylist}>
                  <Text style={[styles.modalButtonText, { color: '#000' }]}>Create</Text>
                </Pressable>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );

  const renderAddToPlaylistModal = () => (
    <Modal
      transparent
      visible={isAddToPlaylistVisible}
      animationType="slide"
      onRequestClose={() => setAddToPlaylistVisible(false)}
    >
      <TouchableWithoutFeedback onPress={() => setAddToPlaylistVisible(false)}>
        <View style={styles.bottomSheetOverlay}>
          <TouchableWithoutFeedback>
            <View style={styles.bottomSheetContent}>
              <View style={styles.sheetHandle} />
              <Text style={styles.bottomSheetTitle}>Add to Playlist</Text>
              <FlatList
                data={playlists}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <Pressable
                    style={styles.playlistOption}
                    onPress={() => handlePlaylistSelect(item.id)}
                  >
                    <Ionicons
                      name="musical-notes"
                      size={22}
                      color={COLORS.textPrimary}
                      style={{ marginRight: 14 }}
                    />
                    <Text style={styles.playlistOptionText}>{item.name}</Text>
                  </Pressable>
                )}
                ListEmptyComponent={
                  <Text style={styles.sheetEmptyText}>No playlists yet</Text>
                }
              />
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );

  // ══════════════════════════════════════
  // Main Render
  // ══════════════════════════════════════

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* ── Top Header ── */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.avatar}>
            <Text style={styles.avatarLetter}>{getInitial(userName)}</Text>
          </View>
          <Text style={styles.headerTitle}>Your Library</Text>
          <Pressable
            style={styles.addButton}
            onPress={() => {
              setActiveTab('playlists');
              setCreatePlaylistVisible(true);
            }}
          >
            <Ionicons name="add" size={26} color={COLORS.textPrimary} />
          </Pressable>
        </View>

        {/* Search bar — always visible, typing switches to Songs tab */}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={COLORS.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search your library"
            placeholderTextColor={COLORS.textSecondary}
            value={searchQuery}
            onChangeText={(text) => {
              setSearchQuery(text);
              if (text.length > 0 && activeTab !== 'songs') {
                setActiveTab('songs');
              }
            }}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
            </Pressable>
          )}
        </View>
      </View>

      {/* ── Tabs ── */}
      <View style={styles.tabsWrapper}>
        <LibraryTabs activeTab={activeTab} onTabChange={setActiveTab} />
      </View>

      {/* ── Tab Content ── */}
      {renderTabContent()}

      {/* ── Modals ── */}
      {renderCreatePlaylistModal()}
      {renderAddToPlaylistModal()}
    </SafeAreaView>
  );
};

// ══════════════════════════════════════
// Styles
// ══════════════════════════════════════
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },

  // ── Header ──
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarLetter: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  headerTitle: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 22,
    fontWeight: 'bold',
    marginLeft: 12,
  },
  addButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // ── Search ──
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 38,
    marginBottom: 4,
  },
  searchInput: {
    flex: 1,
    color: COLORS.textPrimary,
    marginLeft: 8,
    fontSize: 14,
  },

  // ── Tabs ──
  tabsWrapper: {
    paddingHorizontal: 16,
  },

  // ── Lists ──
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // ── Empty States ──
  emptyContainer: {
    alignItems: 'center',
    marginTop: 60,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '600',
    marginTop: 16,
  },
  emptySubtitle: {
    color: COLORS.textMuted,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },

  // ── Create Playlist Button ──
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    marginBottom: 4,
  },
  createIcon: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  createText: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },

  // ── Create Playlist Modal ──
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '82%',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  modalTitle: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  modalInput: {
    width: '100%',
    backgroundColor: COLORS.border,
    color: COLORS.textPrimary,
    borderRadius: 8,
    padding: 14,
    fontSize: 15,
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  modalButtonCancel: {
    padding: 12,
    flex: 1,
    alignItems: 'center',
  },
  modalButtonCreate: {
    backgroundColor: COLORS.accent,
    padding: 12,
    borderRadius: 24,
    flex: 1,
    alignItems: 'center',
    marginLeft: 10,
  },
  modalButtonText: {
    color: COLORS.textPrimary,
    fontWeight: 'bold',
    fontSize: 14,
  },

  // ── Add to Playlist Bottom Sheet ──
  bottomSheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  bottomSheetContent: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '60%',
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: 16,
  },
  bottomSheetTitle: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  playlistOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  playlistOptionText: {
    color: COLORS.textPrimary,
    fontSize: 15,
  },
  sheetEmptyText: {
    color: COLORS.textMuted,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 20,
  },
});

export default LibraryScreen;
