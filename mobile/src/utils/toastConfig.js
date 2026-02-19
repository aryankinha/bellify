import React from 'react';
import { BaseToast, ErrorToast } from 'react-native-toast-message';

/*
  1. Create the config
*/
export const toastConfig = {
  /*
    Overwrite 'success' type,
    by modifying the existing `BaseToast` component
  */
  success: (props) => (
    <BaseToast
      {...props}
      style={{ borderLeftColor: '#1DB954', backgroundColor: '#121212' }}
      contentContainerStyle={{ paddingHorizontal: 15 }}
      text1Style={{
        fontSize: 15,
        fontWeight: 'bold',
        color: '#fff'
      }}
      text2Style={{
        fontSize: 13,
        color: '#b3b3b3'
      }}
    />
  ),
  /*
    Overwrite 'error' type,
    by modifying the existing `ErrorToast` component
  */
  error: (props) => (
    <ErrorToast
      {...props}
      style={{ borderLeftColor: '#E91E63', backgroundColor: '#121212' }}
      contentContainerStyle={{ paddingHorizontal: 15 }}
      text1Style={{
        fontSize: 15,
        fontWeight: 'bold',
        color: '#fff'
      }}
      text2Style={{
        fontSize: 13,
        color: '#b3b3b3'
      }}
    />
  ),
  /*
    'info' type for download / informational toasts
  */
  info: (props) => (
    <BaseToast
      {...props}
      style={{ borderLeftColor: '#1DB954', backgroundColor: '#1a1a1a' }}
      contentContainerStyle={{ paddingHorizontal: 15 }}
      text1Style={{
        fontSize: 15,
        fontWeight: 'bold',
        color: '#1DB954'
      }}
      text2Style={{
        fontSize: 13,
        color: '#b3b3b3'
      }}
    />
  )
};
