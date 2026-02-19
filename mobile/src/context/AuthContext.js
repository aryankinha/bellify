import React, { createContext, useState, useEffect, useContext } from 'react';
import { getToken, saveToken as saveTokenService, logoutUser as logoutUserService } from '../services/authService';
import Toast from 'react-native-toast-message';

const AuthContext = createContext();

// Global cleanup callbacks that will be set by other providers
let audioCleanupCallback = null;
let libraryCleanupCallback = null;

export const registerAudioCleanup = (callback) => {
  audioCleanupCallback = callback;
};

export const registerLibraryCleanup = (callback) => {
  libraryCleanupCallback = callback;
};

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkLoginStatus();
  }, []);

  const checkLoginStatus = async () => {
    const token = await getToken();
    if (token) {
      setIsAuthenticated(true);
    }
    setIsLoading(false);
  };

  const login = async (token) => {
    await saveTokenService(token);
    setIsAuthenticated(true);
  };

  const logout = async () => {
    // Stop any audio playback
    if (audioCleanupCallback) {
      try {
        await audioCleanupCallback();
      } catch (error) {
        console.error('[Auth] Audio cleanup error:', error);
      }
    }
    
    // Clear library data
    if (libraryCleanupCallback) {
      try {
        libraryCleanupCallback();
      } catch (error) {
        console.error('[Auth] Library cleanup error:', error);
      }
    }
    
    // Clear auth token
    await logoutUserService();
    setIsAuthenticated(false);
    
    Toast.show({
      type: 'success',
      text1: 'Logged Out',
      text2: 'See you later!'
    });
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
