// LAYOUT GUIDE: Action Buttons and MiniPlayer
// ============================================
// 
// This guide explains how to properly position action buttons and content
// to prevent overlap with the MiniPlayer and Tab Bar.
// 
// PROBLEM:
// The MiniPlayer is absolutely positioned at the bottom. Without proper spacing,
// buttons and content can be hidden behind it.
// 
// SOLUTIONS:
// 
// 1. FOR SCROLLABLE CONTENT (FlatList, ScrollView):
//    Use the useBottomOffset hook for contentContainerStyle padding
// 
// 2. FOR ABSOLUTE POSITIONED ACTION BUTTONS:
//    Use the useActionButtonOffset hook for the bottom position
// 
// 3. FOR REFERENCE ONLY:
//    Import constants from './layout' if needed
// 
// BEST PRACTICES:
// - Always use hooks instead of hardcoded values
// - The hooks automatically adjust for MiniPlayer visibility
// - Works with both Tab Bar and Safe Area
// - Never hardcode bottom: 0 for action buttons
// - Never use magic numbers like paddingBottom: 100
// 
// EXAMPLES:
// - AddSongsToPlaylistScreen: Uses useActionButtonOffset for bottom action bar
// - PlaylistDetailScreen: Uses useBottomOffset for FlatList padding
// - LibraryScreen: Uses useBottomOffset for scrollable content
//
// See LAYOUT_GUIDE.md for detailed code examples

export {};

