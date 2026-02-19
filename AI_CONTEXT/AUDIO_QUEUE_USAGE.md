# Audio Queue System - Usage Guide

## Overview

The Bellify audio system now supports **3 queue types** for different playback contexts:

1. **Library Queue** - All songs in user's library
2. **Playlist Queue** - Songs within a specific playlist
3. **Artist Queue** - All songs by the same artist/channel

---

## Queue API

### Core Function

```javascript
const { setQueue } = useAudio();

// Unified queue setter
await setQueue(
  songsArray,    // Array of song objects
  startIndex,    // Index to start playback
  type,          // 'library' | 'playlist' | 'artist'
  sourceId       // playlistId or artistName (null for library)
);
```

### Helper Functions

```javascript
const { 
  playFromLibrary,   // Play song from library queue
  playFromPlaylist,  // Play song from playlist queue
  playFromArtist,    // Play song from artist queue
  queueType,         // Current queue type
  queueSourceId,     // Current source identifier
} = useAudio();
```

---

## 1. Library Queue Usage

**When:** User plays a song from Library screen  
**Behavior:** Queue contains all songs in library, auto-play sequentially

### Example: LibraryScreen.js

```javascript
import React from 'react';
import { View, FlatList, TouchableOpacity, Text } from 'react-native';
import { useAudio } from '../audio/useAudio';
import { useLibrary } from '../context/LibraryContext';

const LibraryScreen = () => {
  const { librarySongs } = useLibrary();
  const { playFromLibrary, currentTrack, isPlaying } = useAudio();

  const handlePlaySong = async (song) => {
    await playFromLibrary(song);
  };

  const renderSongItem = ({ item }) => {
    const isCurrentTrack = currentTrack?.videoId === item.videoId;
    
    return (
      <TouchableOpacity onPress={() => handlePlaySong(item)}>
        <View style={{ padding: 15, flexDirection: 'row' }}>
          <Text>{item.title}</Text>
          {isCurrentTrack && isPlaying && <Text> ▶</Text>}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={librarySongs}
        renderItem={renderSongItem}
        keyExtractor={item => item.videoId}
      />
    </View>
  );
};

export default LibraryScreen;
```

**Result:**
- Queue: All songs from `librarySongs`
- Next/Previous: Navigate through entire library
- Auto-advance: Plays next song when current ends

---

## 2. Playlist Queue Usage

**When:** User plays a song from Playlist Detail screen  
**Behavior:** Queue contains only songs in that specific playlist

### Example: PlaylistDetailScreen.js

```javascript
import React, { useState, useEffect } from 'react';
import { View, FlatList, TouchableOpacity, Text } from 'react-native';
import { useAudio } from '../audio/useAudio';
import { playlistService } from '../services/playlistService';

const PlaylistDetailScreen = ({ route }) => {
  const { playlistId } = route.params;
  const [playlistSongs, setPlaylistSongs] = useState([]);
  const [playlistName, setPlaylistName] = useState('');
  
  const { playFromPlaylist, currentTrack, queueType, queueSourceId } = useAudio();

  useEffect(() => {
    loadPlaylistSongs();
  }, [playlistId]);

  const loadPlaylistSongs = async () => {
    const data = await playlistService.getPlaylistById(playlistId);
    setPlaylistSongs(data.songs);
    setPlaylistName(data.name);
  };

  const handlePlaySong = async (song) => {
    await playFromPlaylist(playlistSongs, song, playlistId);
  };

  const isInCurrentQueue = queueType === 'playlist' && queueSourceId === playlistId;

  const renderSongItem = ({ item }) => {
    const isCurrentTrack = isInCurrentQueue && currentTrack?.videoId === item.videoId;
    
    return (
      <TouchableOpacity onPress={() => handlePlaySong(item)}>
        <View style={{ padding: 15 }}>
          <Text>{item.title}</Text>
          {isCurrentTrack && <Text> ▶ Now Playing</Text>}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <Text style={{ fontSize: 24, padding: 20 }}>{playlistName}</Text>
      <FlatList
        data={playlistSongs}
        renderItem={renderSongItem}
        keyExtractor={item => item.videoId}
      />
    </View>
  );
};

export default PlaylistDetailScreen;
```

**Result:**
- Queue: Only songs from `playlistSongs`
- Next/Previous: Navigate within playlist boundaries
- When queue ends: Playback stops

---

## 3. Artist Queue Usage

**When:** User taps a song from Home screen  
**Behavior:** Queue automatically becomes all songs by that artist

### Example: HomeScreen.js

```javascript
import React, { useState, useEffect } from 'react';
import { View, FlatList, TouchableOpacity, Text, Image } from 'react-native';
import { useAudio } from '../audio/useAudio';
import { useLibrary } from '../context/LibraryContext';
import { searchService } from '../services/searchService';

const HomeScreen = () => {
  const [trendingSongs, setTrendingSongs] = useState([]);
  const { librarySongs } = useLibrary();
  const { playFromArtist, currentTrack, queueType, queueSourceId } = useAudio();

  useEffect(() => {
    loadTrendingSongs();
  }, []);

  const loadTrendingSongs = async () => {
    // Load mixed songs from different artists
    const songs = await searchService.getTrending();
    setTrendingSongs(songs);
  };

  const handlePlaySong = async (song) => {
    // Play this song and queue all songs by the same artist
    await playFromArtist(song, librarySongs);
  };

  const renderSongItem = ({ item }) => {
    const artistName = item.channelTitle || item.artist || 'Unknown Artist';
    const isInArtistQueue = 
      queueType === 'artist' && 
      queueSourceId === artistName &&
      currentTrack?.videoId === item.videoId;
    
    return (
      <TouchableOpacity onPress={() => handlePlaySong(item)}>
        <View style={{ padding: 15, flexDirection: 'row', alignItems: 'center' }}>
          <Image source={{ uri: item.thumbnail }} style={{ width: 60, height: 60 }} />
          <View style={{ marginLeft: 15 }}>
            <Text style={{ fontWeight: 'bold' }}>{item.title}</Text>
            <Text style={{ color: '#888' }}>{artistName}</Text>
            {isInArtistQueue && (
              <Text style={{ color: '#1DB954' }}>▶ Playing artist queue</Text>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <Text style={{ fontSize: 24, padding: 20 }}>Trending Now</Text>
      <FlatList
        data={trendingSongs}
        renderItem={renderSongItem}
        keyExtractor={item => item.videoId}
      />
    </View>
  );
};

export default HomeScreen;
```

**Result:**
- Queue: All songs by the same artist (from `librarySongs`)
- Selected song starts first, followed by other artist songs
- Next/Previous: Navigate through artist's songs only

---

## Advanced: Manual Queue Setup

For custom queue scenarios:

```javascript
import { useAudio } from '../audio/useAudio';

const CustomScreen = () => {
  const { setQueue } = useAudio();

  const playCustomQueue = async () => {
    const customSongs = [song1, song2, song3];
    
    await setQueue(
      customSongs,     // Custom array
      0,               // Start at first song
      'playlist',      // Queue type
      'custom-mix'     // Custom identifier
    );
  };

  return <Button title="Play Custom Mix" onPress={playCustomQueue} />;
};
```

---

## Queue State Inspection

Check current queue state:

```javascript
const { 
  queue,           // Current song array
  currentIndex,    // Current position in queue
  queueType,       // 'library' | 'playlist' | 'artist'
  queueSourceId,   // Identifier (playlistId or artistName)
} = useAudio();

// Example: Show queue info
<Text>
  {queueType === 'artist' && `Playing ${queueSourceId}'s songs`}
  {queueType === 'playlist' && `Playlist: ${queueSourceId}`}
  {queueType === 'library' && 'Playing from Library'}
</Text>

<Text>Track {currentIndex + 1} of {queue.length}</Text>
```

---

## Playback Behavior Summary

| Queue Type | Next Button                  | Previous Button               | Auto-advance        |
|------------|------------------------------|-------------------------------|---------------------|
| Library    | Next song in library         | Previous song (or restart)    | ✅ Continues        |
| Playlist   | Next song in playlist        | Previous song (or restart)    | ✅ Continues        |
| Artist     | Next song by same artist     | Previous song (or restart)    | ✅ Continues        |

**Edge Cases:**
- At end of queue → Playback stops
- Previous at 0:00-0:03 → Go to previous track
- Previous after 0:03 → Restart current track
- Empty queue → No action

---

## Migration Notes

### Before (Old API):
```javascript
await playExecutionContext(songs, index); // REMOVED — no longer exists
```

### After (Current API):
```javascript
// Context-aware queue functions
await playFromLibrary(song);                         // Library queue
await playFromPlaylist(songs, song, playlistId);     // Playlist queue
await playFromArtist(song, allSongs);                 // Artist queue
await setQueue(songs, index, 'artist', artistName);  // Manual queue setup
```

> **Note:** `playExecutionContext()` has been fully removed. All callers have been migrated.

---

## Auto-Play on Home Load

HomeScreen automatically starts playback when:
- Library songs are loaded
- No queue is currently active
- First time loading (guarded by ref)

This triggers `playFromLibrary(librarySongs[0])` to initialize the queue with the full library.

---

## Future-Ready Architecture

This system is designed to easily support:

- **Shuffle Mode**: Randomize `queue` array while preserving `queueType`
- **Repeat Mode**: Loop queue when reaching end
- **Recently Played**: New queue type `'recent'`
- **Radio Mode**: New queue type `'radio'` with dynamic loading
- **Queue Management**: Insert/remove songs without breaking context

Example future enhancement:

```javascript
const { setQueue, enableShuffle, setRepeatMode } = useAudio();

// Set queue with options
await setQueue(songs, 0, 'playlist', playlistId);
await enableShuffle(true);  // Future: Randomize queue
await setRepeatMode('all'); // Future: Loop at end
```

---

## Testing Checklist

- [ ] Library queue plays all library songs sequentially
- [ ] Playlist queue stays within playlist boundaries
- [ ] Artist queue filters by channelTitle/artist correctly
- [ ] Next/Previous buttons respect queue boundaries
- [ ] Auto-advance works for all queue types
- [ ] Queue type persists during playback
- [ ] No duplicate songs loaded simultaneously
- [ ] Memory cleanup on queue changes

---

**Last Updated:** February 17, 2026  
**Architecture:** AudioProvider unified queue system (refactored — playbackStateRef removed)
