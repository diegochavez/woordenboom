import { useEffect } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import Animated, { cancelAnimation, Easing, ReduceMotion, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';

import { useMotionReady, useReducedMotion } from '@/hooks/useMotion';
import { colors } from '@/lib/theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);
const circumference = 2 * Math.PI * 30;
const checkLength = 52;

export function CompletionMark() {
  const reduced = useReducedMotion();
  const ready = useMotionReady();
  const ring = useSharedValue(ready && reduced ? 0 : circumference);
  const check = useSharedValue(ready && reduced ? 0 : checkLength);
  const scale = useSharedValue(0.82);
  useEffect(() => {
    cancelAnimation(ring); cancelAnimation(check); cancelAnimation(scale);
    if (reduced && ready) { ring.value = 0; check.value = 0; scale.value = 1; return; }
    if (!ready) return;
    ring.value = circumference;
    check.value = checkLength;
    scale.value = 0.82;
    ring.value = withTiming(0, { duration: 310, reduceMotion: ReduceMotion.System });
    check.value = withDelay(150, withTiming(0, { duration: 230, reduceMotion: ReduceMotion.System }), ReduceMotion.System);
    const ease = Easing.inOut(Easing.cubic);
    scale.value = withSequence(
      withTiming(1.14, { duration: 350, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System }),
      withTiming(1, { duration: 270, easing: ease, reduceMotion: ReduceMotion.System }),
      withDelay(490, withTiming(1.09, { duration: 350, easing: ease, reduceMotion: ReduceMotion.System }), ReduceMotion.System),
      withTiming(1, { duration: 350, easing: ease, reduceMotion: ReduceMotion.System }),
      withDelay(490, withTiming(1.06, { duration: 350, easing: ease, reduceMotion: ReduceMotion.System }), ReduceMotion.System),
      withTiming(1, { duration: 350, easing: ease, reduceMotion: ReduceMotion.System }),
    );
    return () => { cancelAnimation(ring); cancelAnimation(check); cancelAnimation(scale); };
  }, [ready, reduced, ring, check, scale]);
  const ringProps = useAnimatedProps(() => ({ strokeDashoffset: ring.value }));
  const checkProps = useAnimatedProps(() => ({ strokeDashoffset: check.value }));
  const scaleStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return <Animated.View testID="completion-mark" style={scaleStyle}><Svg width={68} height={68} viewBox="0 0 68 68">
    <AnimatedCircle animatedProps={ringProps} cx={34} cy={34} r={30} fill="none" stroke={colors.success} strokeWidth={2}
      strokeDasharray={`${circumference} ${circumference}`} strokeLinecap="round" transform="rotate(-90 34 34)" />
    <AnimatedPath animatedProps={checkProps} d="M20 34l9 9 19-20" fill="none" stroke={colors.success} strokeWidth={2.5}
      strokeDasharray={`${checkLength} ${checkLength}`} strokeLinecap="round" strokeLinejoin="round" />
  </Svg></Animated.View>;
}
