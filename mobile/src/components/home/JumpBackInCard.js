import React, { memo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useAudio } from '../../audio/AudioProvider';

/**
 * Compact horizontal song card used in "Jump Back In" scroll.
 * Square thumbnail + title + artist below.
 */
const JumpBackInCard = ({ song, onPress }) => {
  const { currentTrack, isPlaying } = useAudio();
  const isCurrent = currentTrack?.videoId === song.videoId;

  return (
    <TouchableOpacity
      style={styles.card}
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
        {isCurrent && isPlaying && (
          <View style={styles.playBadge}>
            <Ionicons name="musical-notes" size={10} color="#fff" />
          </View>
        )}
      </View>
      <Text style={[styles.title, isCurrent && styles.titleActive]} numberOfLines={2}>
        {song.title}
      </Text>
      <Text style={styles.artist} numberOfLines={1}>
        {song.channelTitle}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    width: 140,
    marginRight: 12,
  },
  thumbWrap: {
    width: 140,
    height: 140,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#1a1a1a',
    position: 'relative',
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  playBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    backgroundColor: '#1DB954',
    borderRadius: 10,
    paddingHorizontal: 5,
    paddingVertical: 3,
  },
  title: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 6,
    lineHeight: 16,
  },
  titleActive: {
    color: '#1DB954',
  },
  artist: {
    color: '#888',
    fontSize: 11,
    marginTop: 2,
  },
});

export default memo(JumpBackInCard);
