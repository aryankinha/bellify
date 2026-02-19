# LAYOUT GUIDE: Action Buttons and MiniPlayer

## Problem

The MiniPlayer is absolutely positioned at the bottom. Without proper spacing, buttons and content can be hidden behind it.

---

## Solution 1: FOR SCROLLABLE CONTENT (FlatList, ScrollView)

Use the `useBottomOffset` hook for contentContainerStyle padding:

```javascript
import { useBottomOffset } from '../hooks/useBottomOffset';

const MyScreen = () => {
  const bottomOffset = useBottomOffset();

  return (
    <FlatList
      data={items}
      renderItem={renderItem}
      contentContainerStyle={{ paddingBottom: bottomOffset }}
    />
  );
};
```

---

## Solution 2: FOR ABSOLUTE POSITIONED ACTION BUTTONS

Use the `useActionButtonOffset` hook for the bottom position:

```javascript
import { useActionButtonOffset } from '../hooks/useActionButtonOffset';

const MyScreen = () => {
  const actionButtonOffset = useActionButtonOffset();

  return (
    <View>
      {/* Your content */}
      
      <View style={[styles.actionBar, { bottom: actionButtonOffset }]}>
        <TouchableOpacity style={styles.button}>
          <Text>Action</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  actionBar: {
    position: 'absolute',
    // DO NOT set bottom: 0 here - set it dynamically above
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: 'rgba(0,0,0,0.95)',
  },
});
```

---

## Solution 3: FOR REFERENCE ONLY (constants)

If you need the base height estimate, import from constants:

```javascript
import { MINI_PLAYER_HEIGHT } from '../constants/layout';
```

---

## Best Practices

✅ **DO:**
- Always use hooks instead of hardcoded values
- The hooks automatically adjust for MiniPlayer visibility
- Works with both Tab Bar and Safe Area

❌ **DON'T:**
- Never hardcode `bottom: 0` for action buttons
- Never use magic numbers like `paddingBottom: 100`

---

## Examples in Codebase

- **AddSongsToPlaylistScreen**: Uses `useActionButtonOffset` for bottom action bar
- **PlaylistDetailScreen**: Uses `useBottomOffset` for FlatList padding
- **LibraryScreen**: Uses `useBottomOffset` for scrollable content

---

## Quick Reference

| Use Case | Hook | Where to Use |
|----------|------|--------------|
| Scrollable lists | `useBottomOffset()` | FlatList/ScrollView `contentContainerStyle` |
| Fixed bottom buttons | `useActionButtonOffset()` | Absolute positioned View `style={{ bottom }}` |
| Manual calculations | `MINI_PLAYER_HEIGHT` | Import from `constants/layout` |
