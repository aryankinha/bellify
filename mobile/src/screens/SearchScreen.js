import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  ActivityIndicator,
  StyleSheet,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import debounce from 'lodash.debounce';
import { searchVideos, searchLocalSongs, getSuggestions } from '../services/searchService';
import SearchItem from '../components/search/SearchItem';
import { useBottomOffset } from '../hooks/useBottomOffset';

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

const SearchScreen = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [suggestionsLoading, setSuggestionsLoading] = useState(true);
  const [hasSearched, setHasSearched] = useState(false);
  // 'library' = search downloaded songs first, 'youtube' = hit YouTube API
  const [searchMode, setSearchMode] = useState('library');
  const bottomOffset = useBottomOffset();
  const inputRef = useRef(null);

  // ── Fetch suggestions on mount ──
  useEffect(() => {
    const loadSuggestions = async () => {
      setSuggestionsLoading(true);
      const res = await getSuggestions();
      if (res.success && res.data) {
        setSuggestions(res.data);
      }
      setSuggestionsLoading(false);
    };
    loadSuggestions();
  }, []);

  // ── Debounced search ──
  const performSearch = useCallback(
    debounce(async (text, mode) => {
      if (text.length < 2) {
        setResults([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setHasSearched(true);

      if (mode === 'library') {
        // Search local DB first
        const localRes = await searchLocalSongs(text);
        if (localRes.success && localRes.data && localRes.data.length > 0) {
          setResults(localRes.data);
          setLoading(false);
          return;
        }
        // No local results — auto-switch to YouTube and fetch
        setSearchMode('youtube');
        const ytRes = await searchVideos(text);
        if (ytRes.success && ytRes.data) {
          setResults(ytRes.data);
        } else {
          setResults([]);
        }
      } else {
        // YouTube mode — hit API directly
        const ytRes = await searchVideos(text);
        if (ytRes.success && ytRes.data) {
          setResults(ytRes.data);
        } else {
          setResults([]);
        }
      }

      setLoading(false);
    }, 1500),
    []
  );

  const handleTextChange = (text) => {
    setQuery(text);
    if (text.length >= 2) {
      setLoading(true);
      performSearch(text, searchMode);
    } else {
      setResults([]);
      setHasSearched(false);
      setLoading(false);
      // Reset to downloaded mode when clearing search
      setSearchMode('library');
    }
  };

  // When search mode toggles, re-search current query
  const toggleMode = (mode) => {
    if (mode === searchMode) return;
    setSearchMode(mode);
    if (query.length >= 2) {
      setLoading(true);
      setResults([]);
      performSearch(query, mode);
    }
  };

  const clearSearch = () => {
    setQuery('');
    setResults([]);
    setHasSearched(false);
    setLoading(false);
    setSearchMode('library');
  };

  const renderItem = useCallback(({ item }) => <SearchItem item={item} />, []);

  // ── Default state: show suggestions ──
  const renderDefaultState = () => {
    if (suggestionsLoading) {
      return (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={COLORS.accent} />
        </View>
      );
    }

    if (suggestions.length === 0) {
      return (
        <View style={styles.emptyDefault}>
          <View style={styles.emptyIconCircle}>
            <Ionicons name="musical-notes" size={40} color={COLORS.accent} />
          </View>
          <Text style={styles.emptyTitle}>No songs downloaded yet</Text>
          <Text style={styles.emptySubtitle}>
            Search for your favorite songs and they will be downloaded for you to enjoy offline
          </Text>
        </View>
      );
    }

    return (
      <FlatList
        data={suggestions}
        keyExtractor={(item) => `sug-${item.videoId}`}
        renderItem={renderItem}
        contentContainerStyle={{ paddingBottom: bottomOffset }}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.sectionHeader}>
            <Ionicons name="sparkles" size={18} color={COLORS.accent} style={{ marginRight: 8 }} />
            <Text style={styles.sectionTitle}>Recently Added</Text>
          </View>
        }
      />
    );
  };

  // ── Search results state ──
  const renderSearchResults = () => {
    if (loading) {
      return (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={COLORS.accent} />
          <Text style={styles.loadingText}>
            {searchMode === 'library' ? 'Searching downloads...' : 'Searching YouTube...'}
          </Text>
        </View>
      );
    }

    return (
      <FlatList
        data={results}
        keyExtractor={(item) => item.videoId}
        renderItem={renderItem}
        contentContainerStyle={{ paddingBottom: bottomOffset }}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          hasSearched && (
            <View style={styles.emptyDefault}>
              <Ionicons name="search-outline" size={48} color={COLORS.border} />
              <Text style={styles.emptyTitle}>No results found</Text>
              <Text style={styles.emptySubtitle}>
                {searchMode === 'library'
                  ? 'No downloaded songs matched. Try YouTube search instead.'
                  : 'Try a different search term'}
              </Text>
              {searchMode === 'library' && (
                <Pressable
                  style={styles.switchHint}
                  onPress={() => toggleMode('youtube')}
                >
                  <Ionicons name="logo-youtube" size={16} color={COLORS.accent} />
                  <Text style={styles.switchHintText}>Search on YouTube</Text>
                </Pressable>
              )}
            </View>
          )
        }
      />
    );
  };

  const isSearching = query.length >= 2;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <Text style={styles.title}>Search</Text>

        {/* Search bar */}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color={COLORS.textSecondary} />
          <TextInput
            ref={inputRef}
            style={styles.input}
            placeholder="What do you want to listen to?"
            placeholderTextColor={COLORS.textMuted}
            value={query}
            onChangeText={handleTextChange}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <Pressable onPress={clearSearch} hitSlop={8}>
              <Ionicons name="close-circle" size={20} color={COLORS.textMuted} />
            </Pressable>
          )}
        </View>

        {/* Mode toggle — only visible when actively searching */}
        {isSearching && (
          <View style={styles.modeToggle}>
            <Pressable
              style={[
                styles.modeButton,
                searchMode === 'library' && styles.modeButtonActive,
              ]}
              onPress={() => toggleMode('library')}
            >
              <Ionicons
                name="download-outline"
                size={16}
                color={searchMode === 'library' ? '#000' : COLORS.textSecondary}
                style={{ marginRight: 6 }}
              />
              <Text
                style={[
                  styles.modeText,
                  searchMode === 'library' && styles.modeTextActive,
                ]}
              >
                Downloaded
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.modeButton,
                searchMode === 'youtube' && styles.modeButtonActive,
              ]}
              onPress={() => toggleMode('youtube')}
            >
              <Ionicons
                name="logo-youtube"
                size={16}
                color={searchMode === 'youtube' ? '#000' : COLORS.textSecondary}
                style={{ marginRight: 6 }}
              />
              <Text
                style={[
                  styles.modeText,
                  searchMode === 'youtube' && styles.modeTextActive,
                ]}
              >
                YouTube
              </Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* ── Content ── */}
      {isSearching ? renderSearchResults() : renderDefaultState()}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
    backgroundColor: COLORS.bg,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: 14,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 46,
    gap: 10,
  },
  input: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 15,
    height: '100%',
  },

  // ── Mode toggle ──
  modeToggle: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 10,
  },
  modeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: COLORS.border,
  },
  modeButtonActive: {
    backgroundColor: COLORS.accent,
  },
  modeText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  modeTextActive: {
    color: '#000',
  },

  // ── Section header ──
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 10,
  },
  sectionTitle: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },

  // ── Empty / default states ──
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 60,
  },
  loadingText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    marginTop: 12,
  },
  emptyDefault: {
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingTop: 80,
  },
  emptyIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.card,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    color: COLORS.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  switchHint: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    gap: 8,
  },
  switchHintText: {
    color: COLORS.accent,
    fontSize: 14,
    fontWeight: '600',
  },
});

export default SearchScreen;
