import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

/**
 * A small spinning loader with a glowing dot animation.
 * Use inside buttons or overlays to indicate buffering/loading.
 *
 * Props:
 *  - size    : diameter (default 24)
 *  - color   : dot/border color (default #1DB954)
 */
const LoadingSpinner = ({ size = 24, color = '#1DB954' }) => {
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 900,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [spin]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Animated.View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 2.5,
          borderColor: `${color}30`,
          borderTopColor: color,
          transform: [{ rotate }],
        },
      ]}
    />
  );
};

export default LoadingSpinner;
