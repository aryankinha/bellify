import React, { memo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';

/**
 * Quick-access grid item – compact rounded-rect card with thumbnail + title.
 * Used in the 2×2 grid at the top of the Home screen.
 */
const QuickAccessCard = ({ item, onPress }) => {
  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.7}
      onPress={() => onPress?.(item)}
    >
      {item.thumbnail ? (
        <Image
          source={item.thumbnail}
          style={styles.thumb}
          contentFit="cover"
          transition={200}
        />
      ) : (
        <View style={styles.thumbPlaceholder}>
          <Ionicons
            name={item.type === 'library' ? 'heart' : 'musical-notes'}
            size={18}
            color="#1DB954"
          />
        </View>
      )}
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>
          {item.title}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 6,
    overflow: 'hidden',
    flex: 1,
    height: 56,
  },
  thumb: {
    width: 56,
    height: 56,
  },
  thumbPlaceholder: {
    width: 56,
    height: 56,
    backgroundColor: '#282828',
    justifyContent: 'center',
    alignItems: 'center',
  },
  info: {
    flex: 1,
    paddingHorizontal: 10,
  },
  title: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
});

export default memo(QuickAccessCard);
