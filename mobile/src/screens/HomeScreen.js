import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
  Dimensions,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAudio } from '../audio/AudioProvider';
import { useLibrary } from '../context/LibraryContext';
import { getHomeFeed } from '../services/homeService';
import SongCard from '../components/home/SongCard';
import JumpBackInCard from '../components/home/JumpBackInCard';
import NewReleaseRow from '../components/home/NewReleaseRow';
import HorizontalSection from '../components/home/HorizontalSection';
import ShimmerPlaceholder from '../components/ui/ShimmerPlaceholder';
import { useBottomOffset } from '../hooks/useBottomOffset';
import { refreshEvents, EVENTS } from '../utils/refreshEvents';

const HORIZONTAL_PADDING = 16;
const CARD_GAP = 12;
const GRID_CARD_W = (Dimensions.get('window').width - HORIZONTAL_PADDING * 2 - CARD_GAP) / 2;

// ── Skeleton placeholders (shimmer animated) ─────────────────────────
const SkeletonHorizontal = () => (
  <View style={skeletonStyles.hRow}>
    {[0, 1, 2].map((i) => (
      <View key={i} style={skeletonStyles.hCard}>
        <ShimmerPlaceholder width={140} height={140} borderRadius={8} />
        <ShimmerPlaceholder width={100} height={10} borderRadius={4} style={{ marginTop: 8 }} />
      </View>
    ))}
  </View>
);

const SkeletonGrid = () => (
  <View style={skeletonStyles.grid}>
    {[0, 1, 2, 3].map((i) => (
      <View key={i} style={{ width: GRID_CARD_W }}>
        <ShimmerPlaceholder width="100%" height={GRID_CARD_W} borderRadius={8} />
        <ShimmerPlaceholder width={100} height={10} borderRadius={4} style={{ marginTop: 8 }} />
        <ShimmerPlaceholder width={70} height={8} borderRadius={4} style={{ marginTop: 5 }} />
      </View>
    ))}
  </View>
);

const SkeletonBody = () => (
  <View style={{ paddingTop: 16 }}>
    <ShimmerPlaceholder width={150} height={16} borderRadius={4} style={{ marginLeft: HORIZONTAL_PADDING, marginTop: 28 }} />
    <SkeletonHorizontal />
    <ShimmerPlaceholder width={120} height={16} borderRadius={4} style={{ marginLeft: HORIZONTAL_PADDING, marginTop: 28 }} />
    <SkeletonGrid />
  </View>
);

const skeletonStyles = StyleSheet.create({
  hRow: {
    flexDirection: 'row',
    paddingHorizontal: HORIZONTAL_PADDING,
    gap: 12,
    marginTop: 14,
  },
  hCard: { width: 140 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: HORIZONTAL_PADDING,
    gap: CARD_GAP,
    marginTop: 14,
  },
});

// ── Main Screen ──────────────────────────────────────────────────────
const HomeScreen = () => {
  const navigation = useNavigation();
  const { playSong, queue, playFromLibrary } = useAudio();
  const { librarySongs } = useLibrary();
  const bottomOffset = useBottomOffset();
  const autoPlayTriggered = useRef(false);

  const [feed, setFeed] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const hasFetched = useRef(false);

  // ── Auto-play: start library playback on first home load ──────
  useEffect(() => {
    if (!autoPlayTriggered.current && librarySongs.length > 0 && queue.length === 0) {
      autoPlayTriggered.current = true;
      playFromLibrary(librarySongs[0]);
    }
  }, [librarySongs, queue.length]);

  // ── Data fetching ──────────────────────────────────────────────
  const fetchFeed = useCallback(async (isRefresh = false, signal) => {
    if (isRefresh) setRefreshing(true);
    else if (!hasFetched.current) setLoading(true);
    setError(null);

    try {
      const res = await getHomeFeed(signal);
      if (res._cancelled) return;
      if (res.success) {
        setFeed(res.data);
      } else {
        setError(res.message || 'Something went wrong');
      }
    } catch (e) {
      if (e.name === 'AbortError') return;
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
      hasFetched.current = true;
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchFeed(false, controller.signal);
    return () => controller.abort();
  }, [fetchFeed]);

  // ── Refetch when a song is downloaded anywhere in the app ──────
  useEffect(() => {
    const unsub = refreshEvents.on(EVENTS.SONG_DOWNLOADED, () => {
      fetchFeed(true);
    });
    return unsub;
  }, [fetchFeed]);

  // ── Handlers ───────────────────────────────────────────────────
  const handlePlay = useCallback(
    (song) => playSong(song),
    [playSong],
  );

  const handleSearchPress = useCallback(() => {
    navigation.navigate('Search');
  }, [navigation]);

  // ── Greeting (server-driven with local fallback) ───────────────
  const greeting = feed?.greeting || (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning';
    if (h < 18) return 'Good Afternoon';
    return 'Good Evening';
  })();

  // ── Render helpers ─────────────────────────────────────────────
  const renderJumpBackIn = useCallback(
    ({ item }) => <JumpBackInCard song={item} onPress={handlePlay} />,
    [handlePlay],
  );

  // ── Body ───────────────────────────────────────────────────────
  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <View style={skeletonStyles.sectionTitle} />
        </View>
        <SkeletonBody />
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.emptyContainer}>
          <Ionicons name="cloud-offline-outline" size={56} color="#555" />
          <Text style={styles.emptyTitle}>Couldn't load home</Text>
          <Text style={styles.emptySubText}>{error}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const jumpBackIn = feed?.jumpBackIn || [];
  const newReleases = feed?.newReleases || [];
  const songs = librarySongs || [];
  const isEmpty = jumpBackIn.length === 0 && newReleases.length === 0 && songs.length === 0;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: bottomOffset }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchFeed(true)}
            tintColor="#1DB954"
            colors={['#1DB954']}
          />
        }
      >
        {/* ── Greeting Header ─────────────────────────────────────── */}
        <View style={styles.header}>
          <Text style={styles.greeting}>{greeting}</Text>
        </View>

        {/* ── Search Bar (navigates to Search tab) ────────────────── */}
        <TouchableOpacity
          style={styles.searchBar}
          activeOpacity={0.7}
          onPress={handleSearchPress}
        >
          <Ionicons name="search" size={18} color="#b3b3b3" />
          <Text style={styles.searchPlaceholder}>
            What do you want to listen to?
          </Text>
        </TouchableOpacity>

        {isEmpty ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="musical-notes-outline" size={56} color="#555" />
            <Text style={styles.emptyTitle}>Welcome to Bellify</Text>
            <Text style={styles.emptySubText}>
              Search and download songs to build your feed
            </Text>
          </View>
        ) : (
          <>
            {/* ── Jump Back In ──────────────────────────────────── */}
            {jumpBackIn.length > 0 && (
              <HorizontalSection
                title="Jump back in"
                data={jumpBackIn}
                renderItem={renderJumpBackIn}
                keyExtractor={(item) => item.videoId}
              />
            )}

            {/* ── Your Songs (grid of library songs) ────────────── */}
            {songs.length > 0 && (
              <View style={styles.songsSection}>
                <Text style={styles.sectionTitle}>Your songs</Text>
                <View style={styles.songGrid}>
                  {songs.map((song) => (
                    <SongCard
                      key={song.videoId}
                      song={song}
                      onPress={handlePlay}
                    />
                  ))}
                </View>
              </View>
            )}

            {/* ── New Releases ──────────────────────────────────── */}
            {newReleases.length > 0 && (
              <View style={styles.newReleasesSection}>
                <Text style={styles.sectionTitle}>New releases</Text>
                {newReleases.map((song) => (
                  <NewReleaseRow
                    key={song.videoId}
                    song={song}
                    onPress={handlePlay}
                  />
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

// ── Styles ──────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    paddingHorizontal: HORIZONTAL_PADDING,
    paddingTop: 16,
    paddingBottom: 4,
  },
  greeting: {
    color: '#fff',
    fontSize: 26,
    fontWeight: 'bold',
  },

  // Search bar
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    marginHorizontal: HORIZONTAL_PADDING,
    marginTop: 16,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  searchPlaceholder: {
    color: '#b3b3b3',
    fontSize: 14,
    marginLeft: 10,
  },

  // Songs grid
  songsSection: {
    marginTop: 28,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
    paddingHorizontal: HORIZONTAL_PADDING,
    marginBottom: 14,
  },
  songGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: HORIZONTAL_PADDING,
    gap: CARD_GAP,
  },

  // New releases
  newReleasesSection: {
    marginTop: 28,
  },

  // Empty
  emptyContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 80,
  },
  emptyTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
  },
  emptySubText: {
    color: '#888',
    fontSize: 14,
    marginTop: 6,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
});

export default HomeScreen;
