import React, { memo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useAudio } from '../../audio/AudioProvider';

/**
 * Song row for the "New Releases" vertical list.
 * Thumbnail (small) + title/artist + duration + play indicator.
 */
const NewReleaseRow = ({ song, onPress }) => {
  const { currentTrack, isPlaying } = useAudio();
  const isCurrent = currentTrack?.videoId === song.videoId;

  return (
    <TouchableOpacity
      style={styles.row}
      activeOpacity={0.7}
      onPress={() => onPress?.(song)}
    >
      <View style={styles.thumbWrap}>
        <Image
          source={song.thumbnail}
          style={styles.thumb}
          contentFit="cover"
          transition={200}
        />
      </View>
      <View style={styles.info}>
        <Text
          style={[styles.title, isCurrent && styles.titleActive]}
          numberOfLines={1}
        >
          {song.title}
        </Text>
        <Text style={styles.sub} numberOfLines={1}>
          {song.channelTitle}
          {song.duration ? `  •  ${song.duration}` : ''}
        </Text>
      </View>
      {isCurrent && isPlaying ? (
        <Ionicons name="musical-notes" size={16} color="#1DB954" />
      ) : (
        <Ionicons name="play-circle-outline" size={20} color="#888" />
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  thumbWrap: {
    width: 48,
    height: 48,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: '#1a1a1a',
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  info: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  title: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  titleActive: {
    color: '#1DB954',
  },
  sub: {
    color: '#888',
    fontSize: 12,
    marginTop: 2,
  },
});

export default memo(NewReleaseRow);
