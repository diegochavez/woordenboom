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
};

export function nextReviewLabel(nextReviewAt: string | null, dueWords: number) {
  if (dueWords > 0) return `${dueWords} ${dueWords === 1 ? 'word is' : 'words are'} ready to review now.`;
  if (!nextReviewAt) return 'No reviews scheduled yet.';
  const date = new Date(nextReviewAt);
  if (Number.isNaN(date.getTime())) return 'Your next review will appear on the dashboard.';
  return `Next review ${new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(date)}.`;
}
