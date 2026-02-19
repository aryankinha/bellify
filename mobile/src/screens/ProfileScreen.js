import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Alert,
  Animated,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { getUserProfile } from '../services/authService';
import { getPlaylists } from '../services/playlistService';
import { useLibrary } from '../context/LibraryContext';
import { useBottomOffset } from '../hooks/useBottomOffset';
import Toast from 'react-native-toast-message';

// ── Theme Colors (matching app-wide design system) ──
const COLORS = {
  background: '#000',
  surface: '#121212',
  card: '#1a1a1a',
  accent: '#1DB954',
  textPrimary: '#fff',
  textSecondary: '#b3b3b3',
  textMuted: '#888',
  border: '#282828',
  destructive: '#e74c3c',
  skeleton: '#282828',
};

// ── Spacing Scale ──
const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

/**
 * Extract the first letter of a name for the avatar.
 */
const getInitial = (name) => {
  if (!name || typeof name !== 'string') return '?';
  return name.trim().charAt(0).toUpperCase();
};

/**
 * Menu row component with press feedback.
 */
const MenuRow = ({ icon, label, onPress, destructive = false, showChevron = true }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 3,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Pressable onPress={onPress} onPressIn={handlePressIn} onPressOut={handlePressOut}>
      <Animated.View style={[styles.menuRow, { transform: [{ scale: scaleAnim }] }]}>
        <View style={styles.menuRowLeft}>
          <Ionicons
            name={icon}
            size={20}
            color={destructive ? COLORS.destructive : COLORS.textSecondary}
          />
          <Text
            style={[
              styles.menuRowLabel,
              destructive && { color: COLORS.destructive },
            ]}
          >
            {label}
          </Text>
        </View>
        {showChevron && (
          <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
        )}
      </Animated.View>
    </Pressable>
  );
};

/**
 * Stat pill component.
 */
const StatItem = ({ value, label }) => (
  <View style={styles.statItem}>
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

const ProfileScreen = ({ navigation }) => {
  const { logout } = useAuth();
  const { librarySongs } = useLibrary();
  const [user, setUser] = useState(null);
  const [playlistCount, setPlaylistCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const bottomOffset = useBottomOffset();

  // Avatar press animation
  const avatarScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [profileResult, playlistResult] = await Promise.all([
        getUserProfile(),
        getPlaylists(),
      ]);

      if (profileResult.success) {
        setUser(profileResult.data);
      }
      if (playlistResult.success) {
        setPlaylistCount(playlistResult.data?.length || 0);
      }
    } catch (_error) {
      console.error('[Profile] Fetch error:', _error);
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarPressIn = () => {
    Animated.spring(avatarScale, {
      toValue: 0.92,
      useNativeDriver: true,
    }).start();
  };

  const handleAvatarPressOut = () => {
    Animated.spring(avatarScale, {
      toValue: 1,
      friction: 3,
      useNativeDriver: true,
    }).start();
  };

  const handleLogout = () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log Out', style: 'destructive', onPress: logout },
      ]
    );
  };

  const handleNotImplemented = (feature) => {
    Toast.show({
      type: 'info',
      text1: 'Coming Soon',
      text2: `${feature} will be available in a future update.`,
    });
  };

  // ── Loading Skeleton ──
  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.skeletonWrapper}>
          <View style={styles.skeletonAvatar} />
          <View style={[styles.skeletonLine, { width: 140, height: 22, marginBottom: SPACING.sm }]} />
          <View style={[styles.skeletonLine, { width: 200, height: 14 }]} />
          <View style={styles.skeletonStatsRow}>
            <View style={[styles.skeletonLine, { width: 80, height: 50, borderRadius: 12 }]} />
            <View style={[styles.skeletonLine, { width: 80, height: 50, borderRadius: 12 }]} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomOffset }]}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Header Section ── */}
        <View style={styles.header}>
          <Pressable
            onPressIn={handleAvatarPressIn}
            onPressOut={handleAvatarPressOut}
          >
            <Animated.View
              style={[styles.avatarContainer, { transform: [{ scale: avatarScale }] }]}
            >
              <Text style={styles.avatarLetter}>{getInitial(user?.name)}</Text>
            </Animated.View>
          </Pressable>

          <Text style={styles.name}>{user?.name || 'User'}</Text>
          <Text style={styles.email}>{user?.email || 'email@example.com'}</Text>
        </View>

        {/* ── Stats Section ── */}
        <View style={styles.statsRow}>
          <StatItem value={librarySongs?.length || 0} label="Songs" />
          <View style={styles.statsDivider} />
          <StatItem value={playlistCount} label="Playlists" />
        </View>

        {/* ── Account Options Card ── */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Account</Text>

          <MenuRow
            icon="person-outline"
            label="Edit Profile"
            onPress={() => handleNotImplemented('Edit Profile')}
          />
          <View style={styles.menuDivider} />
          <MenuRow
            icon="lock-closed-outline"
            label="Change Password"
            onPress={() => handleNotImplemented('Change Password')}
          />
        </View>

        {/* ── Log Out ── */}
        <View style={styles.sectionCard}>
          <MenuRow
            icon="log-out-outline"
            label="Log Out"
            onPress={handleLogout}
            destructive
            showChevron={false}
          />
        </View>

        {/* ── Version ── */}
        <Text style={styles.versionText}>Bellify v1.0.0</Text>
      </ScrollView>
    </SafeAreaView>
  );
};

// ══════════════════════════════════════
// Styles
// ══════════════════════════════════════
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: SPACING.md,
  },

  // ── Loading Skeleton ──
  skeletonWrapper: {
    flex: 1,
    alignItems: 'center',
    paddingTop: SPACING.xxl,
  },
  skeletonAvatar: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: COLORS.skeleton,
    marginBottom: SPACING.lg,
  },
  skeletonLine: {
    backgroundColor: COLORS.skeleton,
    borderRadius: 6,
  },
  skeletonStatsRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.xl,
  },

  // ── Header ──
  header: {
    alignItems: 'center',
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.lg,
  },
  avatarContainer: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: COLORS.accent,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
    // Subtle shadow
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  avatarLetter: {
    fontSize: 44,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  name: {
    fontSize: 26,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  email: {
    fontSize: 14,
    color: COLORS.textMuted,
  },

  // ── Stats ──
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    marginBottom: SPACING.lg,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: SPACING.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statsDivider: {
    width: 1,
    height: 32,
    backgroundColor: COLORS.border,
    marginHorizontal: SPACING.md,
  },

  // ── Section Card ──
  sectionCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    paddingHorizontal: SPACING.sm,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.sm,
  },

  // ── Menu Row ──
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: SPACING.sm,
  },
  menuRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuRowLabel: {
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  menuDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: COLORS.border,
    marginLeft: 40,
  },

  // ── Footer ──
  versionText: {
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: SPACING.lg,
    marginBottom: SPACING.md,
    opacity: 0.6,
  },
});

export default ProfileScreen;
