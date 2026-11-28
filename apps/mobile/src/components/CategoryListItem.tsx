import { forwardRef, useEffect, useRef, type ComponentRef } from 'react';
import { Pressable, PressableProps, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Animated, { cancelAnimation, ReduceMotion, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { IconName, LineIcon } from '@/components/LineIcon';
import { motion, useReducedMotion } from '@/hooks/useMotion';
import { colors, radii, spacing, type } from '@/lib/theme';

type Props = Omit<PressableProps, 'style'> & { icon?: IconName; accent?: string; description?: string; meta: string; selected?: boolean; style?: StyleProp<ViewStyle>; title: string };
export const CategoryListItem = forwardRef<ComponentRef<typeof Pressable>, Props>(function CategoryListItem({ accent: _accent, icon, description, disabled, meta, selected, title, style, ...props }, ref) {
  const reduced = useReducedMotion();
  const opacity = useSharedValue(selected ? 1 : 0);
  const scale = useSharedValue(1);
  const previousSelected = useRef(selected);
  useEffect(() => {
    cancelAnimation(opacity); cancelAnimation(scale);
    if (previousSelected.current === selected || reduced) {
      opacity.value = selected ? 1 : 0;
      scale.value = 1;
    } else {
      opacity.value = withTiming(selected ? 1 : 0, { duration: motion.selection, reduceMotion: ReduceMotion.System });
      if (selected) {
        scale.value = 0.88;
        scale.value = withSpring(1, { duration: motion.selection, dampingRatio: 0.9, reduceMotion: ReduceMotion.System });
      } else scale.value = 1;
    }
    previousSelected.current = selected;
    return () => { cancelAnimation(opacity); cancelAnimation(scale); };
  }, [selected, reduced, opacity, scale]);
  const checkStyle = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ scale: scale.value }] }));
  const selectable = typeof selected === 'boolean';
  return (
    <Pressable accessibilityRole={selectable ? 'checkbox' : 'button'} accessibilityState={selectable ? { checked: selected, disabled: Boolean(disabled) } : { disabled: Boolean(disabled) }}
      aria-checked={selectable ? selected : undefined} aria-disabled={Boolean(disabled)} disabled={disabled} ref={ref} style={({ pressed }) => [styles.item, pressed && styles.pressed, disabled && styles.disabled, style]} {...props}>
      {icon ? <LineIcon name={icon} size={20} /> : null}
      <View style={styles.copy}>
        <Text style={styles.title}>{title}</Text>
        {description ? <Text style={styles.description}>{description}</Text> : null}
        <Text style={styles.meta}>{meta}</Text>
      </View>
      {selectable ? <View style={[styles.check, selected && styles.checkSelected]}>
        <Animated.View style={checkStyle}><LineIcon color={colors.white} name="check" size={16} /></Animated.View>
      </View> : <LineIcon name="chevron-right" size={20} />}
    </Pressable>
  );
});
const styles = StyleSheet.create({
  item: { alignItems: 'center', borderBottomColor: colors.line, borderBottomWidth: 1, flexDirection: 'row', gap: spacing.lg, minHeight: 88, paddingVertical: spacing.xl },
  pressed: { backgroundColor: colors.surfaceMuted }, disabled: { opacity: 0.55 },
  copy: { flex: 1, minWidth: 0 }, title: { ...type.heading, fontSize: 20, lineHeight: 26 },
  description: { ...type.caption, marginTop: spacing.xs }, meta: { ...type.caption, marginTop: spacing.sm },
  check: { alignItems: 'center', justifyContent: 'center', borderColor: colors.ink, borderRadius: radii.pill, borderWidth: 1, height: 24, width: 24 },
  checkSelected: { backgroundColor: colors.ink },
});
