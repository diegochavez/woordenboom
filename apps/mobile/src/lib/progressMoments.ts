import type { ProgressSummary } from '@/lib/progress';

export type ProgressSnapshot = { summary: ProgressSummary; capturedAt: number };
export const masteryMilestones = [25, 100, 250, 500, 1000];

export function crossedMasteryMilestone(before: ProgressSnapshot | null, after: ProgressSummary) {
  if (!before) return null;
  return masteryMilestones.filter((value) => before.summary.masteredWords < value && after.masteredWords >= value).at(-1) ?? null;
}

export function crossedDailyGoal(before: ProgressSnapshot | null, after: ProgressSummary, now = Date.now()) {
  if (!before || before.summary.timeZone !== after.timeZone || before.summary.dailyGoal !== after.dailyGoal) return false;
  try {
    const calendar = new Intl.DateTimeFormat('en-CA', { timeZone: after.timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
    return calendar.format(before.capturedAt) === calendar.format(now)
      && before.summary.dailyDone < after.dailyGoal && after.dailyDone >= after.dailyGoal;
  } catch { return false; }
}
