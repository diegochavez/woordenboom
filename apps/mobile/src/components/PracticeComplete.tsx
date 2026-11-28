import { useEffect, useState } from 'react';
import { StackState } from '@/components/StackState';
import { getJSON } from '@/lib/api';
import { nextReviewLabel, ProgressSummary } from '@/lib/progress';

type Props = { title: string; total: number; known: number; actionLabel: string; onAction: () => void; onPracticeAgain: () => void };

export function PracticeComplete({ title, total, known, actionLabel, onAction, onPracticeAgain }: Props) {
  const [progress, setProgress] = useState<ProgressSummary | null>(null);
  useEffect(() => {
    let active = true;
    getJSON<ProgressSummary>('/progress/summary').then((value) => { if (active) setProgress(value); }).catch(() => {});
    return () => { active = false; };
  }, []);
  const goalLine = progress ? progress.dailyDone >= progress.dailyGoal
    ? `Today's goal reached · ${progress.dailyDone} of ${progress.dailyGoal} distinct words.`
    : `${progress.dailyDone} of ${progress.dailyGoal} distinct words toward today's goal.` : undefined;
  return <StackState complete title={title} message="Your progress is saved." total={total} known={known}
    goalLine={goalLine} nextReviewLine={progress ? nextReviewLabel(progress.nextReviewAt, progress.dueWords) : undefined}
    actionLabel={actionLabel} onAction={onAction} secondaryLabel="Practice another stack" onSecondary={onPracticeAgain} />;
}
