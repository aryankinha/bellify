import { useState, useEffect, useRef, useCallback } from 'react';
import { getDownloadStatus, requestDownload } from '../services/searchService';
import Toast from 'react-native-toast-message';

export const useDownloadStatus = (videoId, initialStatus = 'idle') => {
  // States: 'idle', 'processing', 'ready', 'failed'
  const [status, setStatus] = useState(initialStatus);
  const pollInterval = useRef(null);

  const stopPolling = useCallback(() => {
    if (pollInterval.current) {
      clearInterval(pollInterval.current);
      pollInterval.current = null;
    }
  }, []);

  const startPolling = useCallback(() => {
    // Avoid multiple intervals
    stopPolling();

    pollInterval.current = setInterval(async () => {
      const result = await getDownloadStatus(videoId);
      
      if (result.success && result.data) {
        const currentStatus = result.data.status;
        
        if (currentStatus === 'ready') {
          setStatus('ready');
          stopPolling();
          Toast.show({
            type: 'success',
            text1: 'Download Complete',
            text2: 'Song is now available in your library'
          });
        } else if (currentStatus === 'failed') {
          setStatus('failed');
          stopPolling();
          Toast.show({
            type: 'error',
            text1: 'Download Failed',
            text2: 'Please try again'
          });
        }
        // If 'processing', continue polling
      } else {
        // If status check fails specifically (network etc), maybe count retries?
        // For now, keep trying or fail? Let's keep trying for robustness unless it's a 404
      }
    }, 3000); // Poll every 3 seconds
  }, [videoId, stopPolling]);

  const requestSongDownload = useCallback(async (songData) => {
    setStatus('processing');
    
    // Initial request
    const result = await requestDownload(songData);
    
    if (result.success) {
      const serverStatus = result.data.status;
      
      if (serverStatus === 'ready') {
        setStatus('ready');
      } else if (serverStatus === 'failed') {
        setStatus('failed');
      } else {
        // processing or queued
        setStatus('processing');
        startPolling();
      }
    } else {
      setStatus('failed');
      Toast.show({
        type: 'error',
        text1: 'Request Failed',
        text2: result.message
      });
    }
  }, [startPolling]);

  // Clean up on unmount
  useEffect(() => {
    return () => stopPolling();
  }, [stopPolling]);

  return {
    status,
    setStatus, // Allow manual override if needed (e.g. from initial check)
    requestSongDownload
  };
};
