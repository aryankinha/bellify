import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const PlaylistItem = ({ playlist, onPress }) => {
  return (
    <TouchableOpacity style={styles.container} onPress={() => onPress(playlist)}>
      <View style={styles.iconContainer}>
        <Ionicons name="musical-notes" size={24} color="#fff" />
      </View>
      
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>{playlist.name}</Text>
        <Text style={styles.count}>{playlist.songCount} {playlist.songCount === 1 ? 'song' : 'songs'}</Text>
      </View>
      
      <Ionicons name="chevron-forward" size={20} color="#b3b3b3" />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#121212',
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 4,
    backgroundColor: '#282828',
    justifyContent: 'center',
    alignItems: 'center',
  },
  info: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  name: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  count: {
    color: '#b3b3b3',
    fontSize: 13,
  },
});

export default PlaylistItem;
