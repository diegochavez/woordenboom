import { getJSON, patchJSON } from '@/lib/api';

export type ProgressSummary = {
  totalWords: number;
  reviewedWords: number;
  masteredWords: number;
  dueWords: number;
  topicsTotal: number;
  topicsStarted: number;
  dailyGoal: number;
  dailyDone: number;
  strengthScore: number;
  nextReviewAt: string | null;
  timeZone: string;
};

export type WeekProgress = { timeZone: string; days: { date: string; distinctWords: number }[] };

export async function getProgressSummary() {
  let summary = await getJSON<ProgressSummary>('/progress/summary');
  const deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (deviceZone && deviceZone !== summary.timeZone) {
    try {
      await patchJSON('/profile/preferences', { timeZone: deviceZone });
      summary = await getJSON<ProgressSummary>('/progress/summary');
    } catch {
      // A temporary preference failure must not hide the learner's progress.
    }
  }
  return summary;
}

export function nextReviewLabel(nextReviewAt: string | null, dueWords: number) {
  if (dueWords > 0) return `${dueWords} ${dueWords === 1 ? 'word is' : 'words are'} ready to review now.`;
  if (!nextReviewAt) return 'No reviews scheduled yet.';
  const date = new Date(nextReviewAt);
  if (Number.isNaN(date.getTime())) return 'Your next review will appear on the dashboard.';
  return `Next review ${new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(date)}.`;
}
