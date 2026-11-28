import { useEffect, useRef } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import Animated, { cancelAnimation, ReduceMotion, useAnimatedProps, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { useReducedMotion } from '@/hooks/useMotion';
import { colors } from '@/lib/theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);
const circumference = 2 * Math.PI * 30;
const checkLength = 52;

export function CompletionMark() {
  const reduced = useReducedMotion();
  const firstRun = useRef(true);
  const ring = useSharedValue(reduced ? 0 : circumference);
  const check = useSharedValue(reduced ? 0 : checkLength);
  useEffect(() => {
    const entrance = firstRun.current;
    firstRun.current = false;
    cancelAnimation(ring); cancelAnimation(check);
    if (reduced || !entrance) { ring.value = 0; check.value = 0; return; }
    ring.value = circumference;
    check.value = checkLength;
    ring.value = withTiming(0, { duration: 310, reduceMotion: ReduceMotion.System });
    check.value = withDelay(150, withTiming(0, { duration: 230, reduceMotion: ReduceMotion.System }), ReduceMotion.System);
    return () => { cancelAnimation(ring); cancelAnimation(check); };
  }, [reduced, ring, check]);
  const ringProps = useAnimatedProps(() => ({ strokeDashoffset: ring.value }));
  const checkProps = useAnimatedProps(() => ({ strokeDashoffset: check.value }));
  return <Svg width={68} height={68} viewBox="0 0 68 68">
    <AnimatedCircle animatedProps={ringProps} cx={34} cy={34} r={30} fill="none" stroke={colors.ink} strokeWidth={2}
      strokeDasharray={`${circumference} ${circumference}`} strokeLinecap="round" transform="rotate(-90 34 34)" />
    <AnimatedPath animatedProps={checkProps} d="M20 34l9 9 19-20" fill="none" stroke={colors.ink} strokeWidth={2.5}
      strokeDasharray={`${checkLength} ${checkLength}`} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>;
}
