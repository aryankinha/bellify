import React from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native';

const TABS = [
  { key: 'recents', label: 'Recents' },
  { key: 'playlists', label: 'Playlists' },
  { key: 'artists', label: 'Artists' },
  { key: 'songs', label: 'Songs' },
];

const LibraryTabs = ({ activeTab, onTabChange }) => {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {TABS.map(tab => {
        const isActive = activeTab === tab.key;
        return (
          <Pressable
            key={tab.key}
            style={[styles.tab, isActive && styles.activeTab]}
            onPress={() => onTabChange(tab.key)}
          >
            <Text style={[styles.tabText, isActive && styles.activeTabText]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 10,
  },
  tab: {
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: 20,
    backgroundColor: '#282828',
  },
  activeTab: {
    backgroundColor: '#1DB954',
  },
  tabText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 13,
  },
  activeTabText: {
    color: '#000',
  },
});

export default LibraryTabs;
