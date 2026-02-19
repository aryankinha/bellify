/**
 * Layout constants for consistent spacing across the app
 */

// MiniPlayer estimated height (44px thumbnail + 16px padding + 8px margin)
// Actual height is measured dynamically, but this is used as a base estimate
export const MINI_PLAYER_HEIGHT = 68;

// Standard spacing for action buttons to stay above MiniPlayer
export const ACTION_BUTTON_SPACING = 16;

// Total safe spacing for absolute positioned elements
export const SAFE_BOTTOM_SPACING = MINI_PLAYER_HEIGHT + ACTION_BUTTON_SPACING;
