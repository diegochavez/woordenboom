import { SafeAreaView } from 'react-native-safe-area-context';
import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, AppState, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { KnowledgeMapPreview } from '@/components/KnowledgeMapPreview';
import { ProgressBar } from '@/components/ProgressBar';
import { CircleButton, OutlineButton } from '@/components/OutlineButton';
import { WeeklyProgress } from '@/components/WeeklyProgress';
import { getJSON } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { subscribeToProgressChanges } from '@/lib/progressEvents';
import { syncReviewReminder } from '@/lib/reminders';
import { getProgressSummary, ProgressSummary, WeekProgress } from '@/lib/progress';
import { colors, layout, spacing, type } from '@/lib/theme';

type KnowledgeMap = {
  availableWords: number;
  knownWords: number;
  learningWords: number;
  ranges: { available: number; endRank: number; known: number; learning: number; startRank: number; total: number }[];
  totalWords: number;
  unseenWords: number;
};

export default function HomeScreen() {
  const { user } = useAuth();
  const userId = user?.id;
  const [progress, setProgress] = useState<ProgressSummary | null>(null);
  const [week, setWeek] = useState<WeekProgress | null>(null);
  const [knowledgeMap, setKnowledgeMap] = useState<KnowledgeMap | null>(null);
  const [error, setError] = useState('');

  const [refreshing, setRefreshing] = useState(false);
  const refreshDashboard = useRef<((showSpinner?: boolean) => void) | null>(null);
  useFocusEffect(useCallback(() => {
    let active = true;
    let latestRequest = 0;
    async function loadDashboard(showSpinner = false) {
      const request = ++latestRequest;
      const isCurrent = () => active && request === latestRequest;
      // Native RefreshControl should only appear after a pull gesture.
      setRefreshing(showSpinner);
      setError('');
      // The daily total can update immediately, even if map/category reads are slow.
      const results = await Promise.allSettled([
        getProgressSummary().then(async (result) => {
          if (isCurrent()) {
            setProgress(result);
            if (userId) void syncReviewReminder(userId, result).catch(() => {});
          }
          const weekly = await getJSON<WeekProgress>('/progress/week');
          if (isCurrent()) setWeek(weekly);
        }),
        getJSON<KnowledgeMap>('/knowledge-map').then((result) => { if (isCurrent()) setKnowledgeMap(result); }),
      ]);
      if (!isCurrent()) return;
      if (results.some((result) => result.status === 'rejected')) setError('Could not refresh all your progress. Try again.');
      setRefreshing(false);
    }
    refreshDashboard.current = (showSpinner = false) => { void loadDashboard(showSpinner); };
    const refresh = () => refreshDashboard.current?.();
    const unsubscribe = subscribeToProgressChanges(refresh);
    let previousState = AppState.currentState;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && previousState !== 'active') refresh();
      previousState = state;
    });
    refresh();
    return () => { active = false; refreshDashboard.current = null; unsubscribe(); subscription.remove(); };
  // A different account must start a fresh dashboard request.
  }, [userId]));

  const previewRanges = knowledgeMap?.ranges.slice(0, 30) ?? [];
  const previewLabel = previewRanges.length ? `100–${previewRanges[previewRanges.length - 1].endRank.toLocaleString()}` : 'No ranges yet';
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => refreshDashboard.current?.(true)} tintColor={colors.ink} colors={[colors.ink]} />}>
        <View style={styles.topBar}>
          <View style={styles.greetingBlock}>
            <Text style={styles.kicker}>Woordenboom</Text>
            <Text style={styles.greeting}>{user?.displayName ? `Hello, ${user.displayName}.` : 'Hello there.'}</Text>
          </View>
          <Link href="/preferences" asChild><CircleButton icon="settings" accessibilityLabel="Preferences" /></Link>
        </View>

        {!progress && !error ? (
          <View style={styles.stateCard}>
            <ActivityIndicator color={colors.deepBlue} />
            <Text style={styles.stateText}>Loading your learning plan</Text>
          </View>
        ) : error && !progress ? (
          <View style={styles.stateCard}>
            <Text style={styles.stateTitle}>Dashboard unavailable</Text>
            <Text style={styles.stateText}>We couldn’t load your progress. Please try again.</Text>
            <OutlineButton label="Try again" onPress={() => refreshDashboard.current?.()} />
          </View>
        ) : progress ? (
          <>
            {error ? <View style={styles.refreshError}>
              <Text accessibilityLiveRegion="polite" style={type.caption}>{error}</Text>
              <OutlineButton label="Retry refresh" variant="text" onPress={() => refreshDashboard.current?.()} />
            </View> : null}
            <View style={styles.heroCard}>
              <Text style={styles.heroBadgeText}>Your daily practice</Text>
              <Text testID="daily-practice-count" accessibilityLiveRegion="polite" style={styles.heroTitle}>{progress.dailyDone}<Text style={styles.heroGoal}> / {progress.dailyGoal}</Text></Text>
              <Text style={styles.heroText}>words practiced today</Text>
              <ProgressBar value={progress.dailyDone} max={progress.dailyGoal} color={colors.ink} height={4} />
              <Text style={styles.practiceCategory}>General vocabulary</Text>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{progress.dueWords}</Text>
                <Text style={styles.statLabel}>due now</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{progress.masteredWords}</Text>
                <Text style={styles.statLabel}>mastered</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{progress.topicsStarted}</Text>
                <Text style={styles.statLabel}>active categories</Text>
              </View>
            </View>

            {week ? <WeeklyProgress week={week} masteredWords={progress.masteredWords} /> : null}

            {knowledgeMap ? <View style={styles.mapSection}>
              <KnowledgeMapPreview ranges={previewRanges} rangeCountLabel={previewLabel} />
              <Link href="/knowledge-map" accessibilityLabel="View full knowledge map" style={styles.viewMore}>View more</Link>
            </View> : null}
          </>
        ) : null}

        <Link href="/disclaimer" style={styles.legalLink}>Data sources and licenses</Link>
      </ScrollView>
      <View style={styles.bottomBar}>
        <View style={styles.bottomBarInner}>
          <Link href={{ pathname: '/review', params: { topics: 'general-vocabulary' } }} asChild>
            <OutlineButton icon="learning" variant="primary" label="Start practice" accessibilityHint="Practice General vocabulary" style={styles.startAction} />
          </Link>
          <Link href="/topics" asChild>
            <CircleButton icon="categories" accessibilityLabel="Choose categories" style={styles.categoryAction} />
          </Link>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  refreshError: { gap: spacing.sm, alignItems: 'flex-start' },
  safeArea: layout.screen, scroll: { flex: 1 }, container: layout.page,
  topBar: { alignItems: 'flex-start', flexDirection: 'row', gap: spacing.md, justifyContent: 'space-between' },
  greetingBlock: { flex: 1, minWidth: 0 }, kicker: type.caption,
  greeting: { ...type.heading, marginTop: spacing.sm },
  heroCard: { gap: spacing.lg, paddingVertical: spacing.lg }, heroBadgeText: type.body,
  heroTitle: { ...type.display, fontSize: 88, lineHeight: 96, letterSpacing: -5, fontVariant: ['tabular-nums'] },
  heroGoal: { fontSize: 32, letterSpacing: -1, color: colors.muted },
  heroText: { ...type.body, marginTop: -spacing.sm },
  practiceCategory: type.caption,
  statsRow: { flexDirection: 'row', gap: spacing.lg, paddingVertical: spacing.sm },
  statCard: { flex: 1, gap: spacing.xs }, statValue: { ...type.title, fontSize: 32 }, statLabel: type.caption,
  mapSection: { gap: spacing.sm }, viewMore: { ...type.label, alignSelf: 'flex-end', paddingVertical: spacing.md },
  bottomBar: { borderTopColor: colors.line, borderTopWidth: 1, backgroundColor: colors.white },
  bottomBarInner: { width: '100%', maxWidth: 600, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.xl, paddingVertical: spacing.md },
  startAction: { flex: 1 }, categoryAction: { width: 56, height: 56, borderWidth: 1, borderColor: colors.ink },
  stateCard: { gap: spacing.lg, paddingVertical: spacing.section }, stateTitle: type.heading, stateText: type.body,
  legalLink: { ...type.caption, paddingVertical: spacing.md },
});
