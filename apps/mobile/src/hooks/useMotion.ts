import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform } from 'react-native';
import { cancelAnimation, ReduceMotion, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

export const motion = { press: 110, selection: 180, word: 160, sheet: 180, progress: 280, complete: 260 };
let reducedPreference = true;
let motionPreferenceReady = false;
const listeners = new Set<() => void>();
let preferenceVersion = 0;
function subscribe(listener: () => void) {
  listeners.add(listener);
  // One native listener is enough for all progress fills and controls.
  if (listeners.size === 1) {
    const version = ++preferenceVersion;
    let changed = false;
    const update = (value: boolean) => { reducedPreference = value; motionPreferenceReady = true; listeners.forEach((notify) => notify()); };
    subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => { changed = true; update(value); });
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (version === preferenceVersion && !changed) update(value);
    }).catch(() => { if (version === preferenceVersion) update(true); });
  }
  return () => { listeners.delete(listener); if (!listeners.size) { ++preferenceVersion; subscription?.remove(); } };
}
let subscription: ReturnType<typeof AccessibilityInfo.addEventListener> | undefined;
export function useReducedMotion() {
  return useSyncExternalStore(subscribe, () => reducedPreference, () => true);
}
export function useMotionReady() {
  return useSyncExternalStore(subscribe, () => motionPreferenceReady, () => false);
}

export function usePressFeedback(pressedScale: number, disabled = false, textOnly = false, busy = false) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);
  function pressIn() {
    if (reduced || disabled) return;
    if (textOnly) opacity.value = withTiming(0.65, { duration: 70, reduceMotion: ReduceMotion.System });
    else scale.value = pressedScale;
  }
  function pressOut() {
    if (textOnly) opacity.value = reduced ? 1 : withTiming(1, { duration: motion.press, reduceMotion: ReduceMotion.System });
    else if (reduced) scale.value = 1;
    else {
      // A very short tap can release before the first compressed frame renders.
      scale.value = pressedScale;
      scale.value = withSpring(1, { duration: 180, dampingRatio: 0.55,
        clamp: { min: pressedScale, max: 1.02 }, reduceMotion: ReduceMotion.System });
    }
  }
  useEffect(() => {
    if (reduced) {
      cancelAnimation(scale); cancelAnimation(opacity);
      scale.value = 1; opacity.value = 1;
    }
    return () => { cancelAnimation(scale); cancelAnimation(opacity); };
  }, [reduced, scale, opacity]);
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: disabled && !busy ? 0.45 : opacity.value,
    transform: [{ scale: scale.value }],
  }));
  return { animatedStyle, pressIn, pressOut };
}

export function useCompletionMotion(complete: boolean) {
  const reduced = useReducedMotion();
  const ready = useMotionReady();
  const opacity = useSharedValue(complete && (!ready || !reduced) ? 0 : 1);
  const offset = useSharedValue(complete && (!ready || !reduced) ? 10 : 0);
  useEffect(() => {
    cancelAnimation(opacity); cancelAnimation(offset);
    if (!complete) { opacity.value = 1; offset.value = 0; return; }
    if (!ready) return;
    if (reduced) { opacity.value = 1; offset.value = 0; return; }
    opacity.value = 0; offset.value = 10;
    opacity.value = withTiming(1, { duration: motion.complete, reduceMotion: ReduceMotion.System });
    offset.value = withTiming(0, { duration: motion.complete, reduceMotion: ReduceMotion.System });
    return () => { cancelAnimation(opacity); cancelAnimation(offset); };
  }, [complete, ready, reduced, opacity, offset]);
  return useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ translateY: offset.value }] }));
}

export function useProgressPulse(value: number, recalled: boolean) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const previous = useRef(value);
  useEffect(() => {
    if (value > previous.current && recalled && !reduced) {
      scale.value = withSequence(
        withTiming(1.1, { duration: 90, reduceMotion: ReduceMotion.System }),
        withSpring(1, { duration: 125, dampingRatio: 0.7, reduceMotion: ReduceMotion.System }),
      );
    }
    if (reduced) { cancelAnimation(scale); scale.value = 1; }
    previous.current = value;
    return () => cancelAnimation(scale);
  }, [value, recalled, reduced, scale]);
  return useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
}
// Initial values are already rendered: only subsequent changes animate.
export function useMotionValue(target: number, duration: number, native = true) {
  const reduced = useReducedMotion();
  const [value] = useState(() => new Animated.Value(target));
  useEffect(() => {
    value.stopAnimation();
    if (reduced) { value.setValue(target); return; }
    const animation = Animated.timing(value, { toValue: target, duration,
      easing: Easing.out(Easing.quad), useNativeDriver: native && Platform.OS !== 'web', isInteraction: false });
    animation.start();
    return () => animation.stop();
  }, [target, duration, native, reduced, value]);
  return value;
}
export function useReveal(duration: number) {
  const reduced = useReducedMotion();
  const [opacity] = useState(() => new Animated.Value(reduced ? 1 : 0));
  useEffect(() => {
    if (reduced) { opacity.stopAnimation(); opacity.setValue(1); return; }
    const animation = Animated.timing(opacity, { toValue: 1, duration,
      easing: Easing.out(Easing.quad), useNativeDriver: Platform.OS !== 'web', isInteraction: false });
    animation.start();
    return () => animation.stop();
  }, [duration, opacity, reduced]);
  return opacity;
}
