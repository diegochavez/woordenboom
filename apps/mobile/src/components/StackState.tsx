import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CompletionMark } from '@/components/CompletionMark';
import { OutlineButton } from '@/components/OutlineButton';
import { ProgressBar } from '@/components/ProgressBar';
import { useCompletionMotion } from '@/hooks/useMotion';
import { colors, layout, spacing, type } from '@/lib/theme';

type Props = { title: string; message: string; loading?: boolean; complete?: boolean; total?: number; known?: number;
  goalLine?: string; nextReviewLine?: string; milestoneLines?: string[];
  actionLabel?: string; onAction?: () => void; secondaryLabel?: string; onSecondary?: () => void };
export function StackState({ title, message, loading, complete, total = 0, known = 0, goalLine, nextReviewLine, milestoneLines = [], actionLabel, onAction, secondaryLabel, onSecondary }: Props) {
  const completionStyle = useCompletionMotion(Boolean(complete));
  if (complete) return <SafeAreaView style={layout.screen}>
    <ScrollView contentContainerStyle={styles.completeContent}>
      <Animated.View style={[styles.completeIntro, completionStyle]}>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><CompletionMark /></View>
        <View style={styles.resultNumberRow}>
          <Text style={styles.resultNumber}>{total}</Text>
          <Text style={styles.resultLabel}>{total === 1 ? 'word practiced' : 'words practiced'}</Text>
        </View>
        <ProgressBar value={total} max={total} color={colors.ink} height={2} />
        <Text accessibilityRole="header" style={styles.completeTitle}>{title}</Text>
        <Text style={type.body}>{message}</Text>
      </Animated.View>
      <View style={styles.completeDetails}>
        <View style={styles.completeStats}>
          <View style={styles.completeStat}><Text style={styles.statNumber}>{known}</Text><Text style={type.caption}>recalled</Text></View>
          <View style={styles.completeStat}><Text style={styles.statNumber}>{Math.max(0, total - known)}</Text><Text style={type.caption}>to revisit</Text></View>
        </View>
        {milestoneLines.length ? <View style={styles.milestones} accessibilityLiveRegion="polite">
          {milestoneLines.map((line) => <Text key={line} style={styles.milestone}>{line}</Text>)}
        </View> : null}
        {goalLine ? <Text accessibilityLiveRegion="polite" style={type.body}>{goalLine}</Text> : null}
        {nextReviewLine ? <Text style={type.caption}>{nextReviewLine}</Text> : null}
      </View>
      <View style={styles.completeActions}>
        {actionLabel && onAction ? <OutlineButton label={actionLabel} onPress={onAction} variant="primary" /> : null}
        {secondaryLabel && onSecondary ? <OutlineButton label={secondaryLabel} onPress={onSecondary} /> : null}
      </View>
    </ScrollView>
  </SafeAreaView>;
  return (
    <SafeAreaView style={layout.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.copy}>
          {loading ? <ActivityIndicator color={colors.ink} /> : null}
          <Text accessibilityRole="header" style={type.display}>{title}</Text>
          <Text accessibilityLiveRegion="polite" style={type.body}>{message}</Text>
        </View>
        <View style={styles.actions}>
          {actionLabel && onAction ? <OutlineButton label={actionLabel} onPress={onAction} variant="primary" /> : null}
          {secondaryLabel && onSecondary ? <OutlineButton label={secondaryLabel} onPress={onSecondary} /> : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  content: { ...layout.page, flexGrow: 1, paddingBottom: spacing.xl },
  copy: { flexGrow: 1, justifyContent: 'center', gap: spacing.xl, paddingVertical: spacing.section },
  actions: { gap: spacing.md },
  completeContent: { ...layout.page, flexGrow: 1, gap: spacing.xl, paddingBottom: spacing.xl },
  completeIntro: { gap: spacing.md, paddingTop: spacing.lg },
  resultNumberRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.md, flexWrap: 'wrap' },
  resultNumber: { color: colors.ink, fontSize: 76, lineHeight: 82, fontWeight: '600', letterSpacing: -3, fontVariant: ['tabular-nums'] },
  resultLabel: { ...type.body, color: colors.muted },
  completeTitle: { ...type.title, marginTop: spacing.sm },
  completeDetails: { gap: spacing.lg },
  completeStats: { flexDirection: 'row', gap: spacing.xl, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: spacing.lg },
  completeStat: { flex: 1, gap: spacing.xs },
  statNumber: { ...type.title, fontVariant: ['tabular-nums'] },
  milestones: { borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.ink, paddingVertical: spacing.md, gap: spacing.xs },
  milestone: { ...type.heading },
  completeActions: { gap: spacing.md, marginTop: 'auto', paddingTop: spacing.lg },
});
