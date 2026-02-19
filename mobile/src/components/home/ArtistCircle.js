import React, { memo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';

/**
 * Circular artist card for the "Recommended Artists" section.
 */
const ArtistCircle = ({ artist }) => {
  return (
    <View style={styles.container}>
      <View style={styles.circle}>
        {artist.thumbnail ? (
          <Image
            source={artist.thumbnail}
            style={styles.image}
            contentFit="cover"
            transition={200}
          />
        ) : (
          <View style={styles.placeholder} />
        )}
      </View>
      <Text style={styles.name} numberOfLines={2}>
        {artist.name}
      </Text>
      <Text style={styles.sub}>
        {artist.songCount} {artist.songCount === 1 ? 'song' : 'songs'}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    width: 110,
    marginRight: 14,
  },
  circle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    overflow: 'hidden',
    backgroundColor: '#1a1a1a',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#282828',
  },
  name: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 8,
    textAlign: 'center',
  },
  sub: {
    color: '#888',
    fontSize: 10,
    marginTop: 2,
  },
});

export default memo(ArtistCircle);
