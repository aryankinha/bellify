import { useAudio } from '../audio/useAudio';
import { MINI_PLAYER_HEIGHT } from '../constants/layout';

/**
 * Returns the bottom offset for absolute positioned action buttons
 * to ensure they sit above the MiniPlayer and Tab Bar.
 * 
 * Use this for bottom action bars, floating action buttons, etc.
 * 
 * @returns {number} Bottom offset in pixels
 */
export function useActionButtonOffset() {
  const { miniPlayerHeight, tabBarHeight } = useAudio();
  
  // Use measured miniPlayerHeight when available, fallback to constant
  const playerHeight = miniPlayerHeight > 0 ? miniPlayerHeight : MINI_PLAYER_HEIGHT;
  
  return playerHeight + tabBarHeight + 16; // +16 for spacing
}
