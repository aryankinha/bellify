import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import LibraryScreen from '../screens/LibraryScreen';
import PlaylistDetailScreen from '../screens/PlaylistDetailScreen';
import AddSongsToPlaylistScreen from '../screens/AddSongsToPlaylistScreen';

const Stack = createNativeStackNavigator();

const LibraryStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#000' } }}>
      <Stack.Screen name="LibraryMain" component={LibraryScreen} />
      <Stack.Screen name="PlaylistDetail" component={PlaylistDetailScreen} />
      <Stack.Screen
        name="AddSongsToPlaylist"
        component={AddSongsToPlaylistScreen}
        options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
      />
    </Stack.Navigator>
  );
};

export default LibraryStack;
