import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';

const SongItem = ({ song, onRemove, onAddToPlaylist, onPress }) => {
  // Format duration from seconds to mm:ss
  const formatDuration = (seconds) => {
    if (!seconds) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    const minsStr = mins < 10 ? '0' + mins : mins;
    const secsStr = secs < 10 ? '0' + secs : secs;
    return `${mins}:${secsStr}`; // Fixed formatting logic implicitly
  };
  
  // Format logic in original was ok but let's just stick to minimal changes
  const formatTime = (time) => {
      if (!time) return '0:00';
      // If it's already a formatted string like "4:05", just return it
      if (typeof time === 'string' && time.includes(':')) return time;
      
      const minutes = Math.floor(time / 60);
      const seconds = Math.floor(time % 60);
      return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  }

  return (
    <TouchableOpacity style={styles.container} onPress={() => onPress && onPress(song)}>
      <Image source={song.thumbnail} style={styles.thumbnail} contentFit="cover" />
      
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>{song.title}</Text>
        <Text style={styles.artist} numberOfLines={1}>{song.channelTitle || 'Unknown Artist'}</Text>
        <Text style={styles.duration}>{formatTime(song.duration)}</Text>
      </View>

      <TouchableOpacity style={styles.menuButton} onPress={() => onAddToPlaylist(song)}>
         <Ionicons name="add-circle-outline" size={24} color="#b3b3b3" />
      </TouchableOpacity>
      
      {onRemove && (
        <TouchableOpacity style={styles.menuButton} onPress={() => onRemove(song.videoId)}>
             <Ionicons name="trash-outline" size={20} color="#b3b3b3" />
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#121212',
  },
  thumbnail: {
    width: 50,
    height: 50,
    borderRadius: 4,
    backgroundColor: '#333',
  },
  info: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  title: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '500',
    marginBottom: 4,
  },
  artist: {
    color: '#b3b3b3',
    fontSize: 13,
  },
  duration: {
    color: '#888',
    fontSize: 11,
    marginTop: 2,
  },
  menuButton: {
    padding: 8,
  },
});

export default SongItem;
