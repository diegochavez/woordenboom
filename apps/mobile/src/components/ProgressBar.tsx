import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { motion, useReducedMotion } from '@/hooks/useMotion';
import { colors, radii } from '@/lib/theme';

type ProgressBarProps = {
  value: number;
  max: number;
  color?: string;
  height?: number;
  trackColor?: string;
};

export function ProgressBar({ value, max, color = colors.ink, height = 4, trackColor = colors.track }: ProgressBarProps) {
  const percent = Math.max(0, Math.min(100, max === 0 ? 0 : (value / max) * 100));

  const reduced = useReducedMotion();
  const fill = useSharedValue(percent);
  useEffect(() => {
    cancelAnimation(fill);
    fill.value = reduced ? percent : withTiming(percent, { duration: motion.progress, reduceMotion: ReduceMotion.System });
    return () => cancelAnimation(fill);
  }, [fill, percent, reduced]);
  const fillStyle = useAnimatedStyle(() => ({ width: `${fill.value}%` }));
  return (
    <View aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(percent)} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(percent) }} style={[styles.track, { height, backgroundColor: trackColor }]}>
      <Animated.View style={[styles.fill, fillStyle, { backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    backgroundColor: colors.track,
    borderRadius: radii.pill,
    overflow: 'hidden',
    width: '100%',
  },
  fill: {
    borderRadius: radii.pill,
    height: '100%',
  },
});
