import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';

/**
 * Large hero card for the most recently played song.
 */
const RecentCard = ({ song, onPress }) => {
  if (!song) return null;

  return (
    <Pressable style={styles.container} onPress={() => onPress && onPress(song)}>
      <Image source={song.thumbnail} style={styles.image} contentFit="cover" />
      <View style={styles.overlay}>
        <View style={styles.textContainer}>
          <Text style={styles.label}>LAST PLAYED</Text>
          <Text style={styles.title} numberOfLines={2}>{song.title}</Text>
          <Text style={styles.artist} numberOfLines={1}>{song.channelTitle || 'Unknown Artist'}</Text>
        </View>
        <View style={styles.playButton}>
          <Ionicons name="play" size={24} color="#000" />
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#1a1a1a',
    marginBottom: 20,
    height: 180,
  },
  image: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 16,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    padding: 16,
  },
  textContainer: {
    flex: 1,
    marginRight: 12,
  },
  label: {
    color: '#1DB954',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  title: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  artist: {
    color: '#b3b3b3',
    fontSize: 13,
  },
  playButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#1DB954',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default RecentCard;
