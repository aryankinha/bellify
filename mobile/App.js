import 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { View, ActivityIndicator, StyleSheet, Platform } from 'react-native';
import * as NavigationBar from 'expo-navigation-bar';
import TabNavigator from './src/navigation/TabNavigator';
import AuthStack from './src/navigation/AuthStack';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import Toast from 'react-native-toast-message';
import { toastConfig } from './src/utils/toastConfig';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AudioProvider } from './src/audio/AudioProvider';
import MiniPlayer from './src/components/player/MiniPlayer';
import { API_URL } from './src/config';

console.log('Bellify using API:', API_URL);

const AppContent = () => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#1DB954" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <NavigationContainer>
        {isAuthenticated ? (
          <TabNavigator />
        ) : (
          <AuthStack />
        )}
        <StatusBar style="light" />
        <Toast config={toastConfig} position="top" topOffset={60} />
      </NavigationContainer>
      {isAuthenticated && <MiniPlayer />}
    </View>
  );
};

import { LibraryProvider } from './src/context/LibraryContext';

export default function App() {
  // Configure Android immersive mode
  useEffect(() => {
    if (Platform.OS === 'android') {
      const configureNavigationBar = async () => {
        try {
          await NavigationBar.setPositionAsync('absolute');
          await NavigationBar.setVisibilityAsync('hidden');
          await NavigationBar.setBehaviorAsync('overlay-swipe');
          await NavigationBar.setBackgroundColorAsync('#00000000');
        } catch (_) {
          // Silently ignore on Android versions with edge-to-edge enabled
        }
      };
      
      configureNavigationBar();
    }
  }, []);

  return (
    <GestureHandlerRootView style={styles.container}>
      <SafeAreaProvider>
        <AuthProvider>
          <LibraryProvider>
             <AudioProvider>
                <AppContent />
             </AudioProvider>
          </LibraryProvider>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
});
