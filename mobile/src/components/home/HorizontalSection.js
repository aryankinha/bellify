import React from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';

/**
 * Reusable section wrapper with a title + horizontal FlatList.
 * Props:
 *   title       – section heading
 *   data        – array of items
 *   renderItem  – FlatList renderItem function
 *   keyExtractor– optional (defaults to index-based)
 */
const HorizontalSection = ({ title, data, renderItem, keyExtractor }) => {
  if (!data || data.length === 0) return null;

  return (
    <View style={styles.section}>
      <Text style={styles.title}>{title}</Text>
      <FlatList
        data={data}
        renderItem={renderItem}
        keyExtractor={keyExtractor || ((_, i) => String(i))}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.list}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    marginTop: 28,
  },
  title: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  list: {
    paddingHorizontal: 16,
  },
});

export default HorizontalSection;
