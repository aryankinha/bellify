import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

/**
 * A reusable shimmer/pulse placeholder for loading states.
 * Renders a pulsing rectangle with rounded corners.
 *
 * Props:
 *  - width, height   : dimensions (number or string like '100%')
 *  - borderRadius     : defaults to 8
 *  - style            : extra style overrides
 */
const ShimmerPlaceholder = ({ width, height, borderRadius = 8, style }) => {
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.7,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: '#2a2a2a',
          opacity,
        },
        style,
      ]}
    />
  );
};

export default ShimmerPlaceholder;
