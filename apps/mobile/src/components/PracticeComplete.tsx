import { useEffect, useState } from 'react';
import { StackState } from '@/components/StackState';
import { getProgressSummary, nextReviewLabel, ProgressSummary } from '@/lib/progress';
import { useAuth } from '@/lib/auth';
import { syncReviewReminder } from '@/lib/reminders';

type Props = { title: string; total: number; known: number; actionLabel: string; onAction: () => void; onPracticeAgain: () => void };

export function PracticeComplete({ title, total, known, actionLabel, onAction, onPracticeAgain }: Props) {
  const { user } = useAuth();
  const [progress, setProgress] = useState<ProgressSummary | null>(null);
  useEffect(() => {
    let active = true;
    getProgressSummary().then((value) => {
      if (active) {
        setProgress(value);
        if (user?.id) void syncReviewReminder(user.id, value).catch(() => {});
      }
    }).catch(() => {});
    return () => { active = false; };
  }, [user?.id]);
  const goalLine = progress ? progress.dailyDone >= progress.dailyGoal
    ? `Today's goal reached · ${progress.dailyDone} of ${progress.dailyGoal} distinct words.`
    : `${progress.dailyDone} of ${progress.dailyGoal} distinct words toward today's goal.` : undefined;
  return <StackState complete title={title} message="Your progress is saved." total={total} known={known}
    goalLine={goalLine} nextReviewLine={progress ? nextReviewLabel(progress.nextReviewAt, progress.dueWords) : undefined}
    actionLabel={actionLabel} onAction={onAction} secondaryLabel="Practice another stack" onSecondary={onPracticeAgain} />;
}
