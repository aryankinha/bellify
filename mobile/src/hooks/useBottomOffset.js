import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAudio } from '../audio/useAudio';

/**
 * Returns the total bottom offset needed for scroll containers
 * to prevent content from being hidden behind the MiniPlayer + Tab Bar.
 *
 * @param {number} extra - Optional extra padding (default 16)
 * @returns {number} Total bottom offset in pixels
 */
export function useBottomOffset(extra = 16) {
  const { miniPlayerHeight, tabBarHeight } = useAudio();
  const insets = useSafeAreaInsets();

  // miniPlayerHeight already accounts for itself
  // tabBarHeight is the measured tab bar height
  // insets.bottom handles the home indicator / safe area
  return miniPlayerHeight + tabBarHeight + extra;
}
