import React, { memo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useAudio } from '../../audio/AudioProvider';
import LoadingSpinner from '../ui/LoadingSpinner';

const CARD_GAP = 12;
const HORIZONTAL_PADDING = 16;
const CARD_WIDTH = (Dimensions.get('window').width - HORIZONTAL_PADDING * 2 - CARD_GAP) / 2;

const SongCard = ({ song, onPress }) => {
    const { currentTrack, isPlaying, isLoading } = useAudio();
    const isCurrent = currentTrack?.videoId === song.videoId;
    const isBuffering = isCurrent && isLoading;

    return (
        <TouchableOpacity
            style={styles.card}
            onPress={() => onPress(song)}
            activeOpacity={0.7}
        >
            <View style={styles.thumbnailWrapper}>
                <Image
                    source={song.thumbnail}
                    style={styles.thumbnail}
                    contentFit="cover"
                    transition={200}
                />

                {/* Loading / buffering overlay */}
                {isBuffering && (
                    <View style={styles.loadingOverlay}>
                        <LoadingSpinner size={28} color="#1DB954" />
                    </View>
                )}

                {/* Play / Pause overlay (only when not buffering) */}
                {!isBuffering && (
                    <View
                        style={[
                            styles.playOverlay,
                            isCurrent && isPlaying && styles.playOverlayActive,
                        ]}
                        pointerEvents={isCurrent && isPlaying ? 'auto' : 'none'}
                    >
                        <View style={styles.playCircle}>
                            <Ionicons
                                name={isCurrent && isPlaying ? 'pause' : 'play'}
                                size={18}
                                color="#000"
                                style={isCurrent && isPlaying ? {} : { marginLeft: 2 }}
                            />
                        </View>
                    </View>
                )}

                {/* Now-playing indicator */}
                {isCurrent && !isBuffering && (
                    <View style={styles.nowPlayingBadge}>
                        <Ionicons name="musical-notes" size={10} color="#fff" />
                    </View>
                )}
            </View>

            <Text style={[styles.title, isCurrent && styles.titleActive]} numberOfLines={2}>
                {song.title}
            </Text>
            <Text style={styles.channel} numberOfLines={1}>
                {song.channelTitle}
            </Text>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    card: {
        width: CARD_WIDTH,
        marginBottom: 20,
    },
    thumbnailWrapper: {
        width: '100%',
        aspectRatio: 1,
        borderRadius: 8,
        overflow: 'hidden',
        backgroundColor: '#1a1a1a',
        position: 'relative',
    },
    thumbnail: {
        width: '100%',
        height: '100%',
    },
    loadingOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.55)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    playOverlay: {
        position: 'absolute',
        bottom: 8,
        right: 8,
        opacity: 0,
    },
    playOverlayActive: {
        opacity: 1,
    },
    playCircle: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#1DB954',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 6,
        elevation: 8,
    },
    nowPlayingBadge: {
        position: 'absolute',
        top: 8,
        left: 8,
        backgroundColor: '#1DB954',
        borderRadius: 10,
        paddingHorizontal: 6,
        paddingVertical: 3,
    },
    title: {
        color: '#fff',
        fontSize: 13,
        fontWeight: '600',
        marginTop: 8,
        lineHeight: 18,
    },
    titleActive: {
        color: '#1DB954',
    },
    channel: {
        color: '#a0a0a0',
        fontSize: 11,
        marginTop: 2,
    },
});

export default memo(SongCard);
