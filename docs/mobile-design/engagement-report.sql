-- Run with: psql "$DATABASE_URL" -v release_at='2026-11-29 00:00:00+00' -f docs/mobile-design/engagement-report.sql
-- Replace release_at with the TestFlight build's actual availability time.
-- Each cohort covers seven days; run at least 14 days after release so both
-- cohorts have a complete seven-day return window.
WITH release AS (
  SELECT :'release_at'::timestamptz AS at
), windows AS (
  SELECT 'before' AS period, at - interval '14 days' AS starts, at - interval '7 days' AS ends FROM release
  UNION ALL
  SELECT 'after', at, at + interval '7 days' FROM release
), session_counts AS (
  SELECT w.period,
    count(s.id) AS started,
    count(s.id) FILTER (WHERE s.completed_at IS NOT NULL) AS completed
  FROM windows w
  LEFT JOIN learning_sessions s ON s.started_at >= w.starts AND s.started_at < w.ends AND s.question_count > 0
  GROUP BY w.period
), due_counts AS (
  SELECT w.period,
    count(a.id) FILTER (WHERE a.was_due) AS due_answers,
    count(a.id) FILTER (WHERE a.was_due AND a.was_correct) AS due_recalled,
    count(DISTINCT a.user_id) AS active_learners
  FROM windows w
  LEFT JOIN practice_activity a ON a.practiced_at >= w.starts AND a.practiced_at < w.ends
  GROUP BY w.period
), returns AS (
  SELECT w.period, count(DISTINCT a.user_id) AS cohort_learners,
    count(DISTINCT a.user_id) FILTER (WHERE EXISTS (
      SELECT 1 FROM practice_activity later
      WHERE later.user_id = a.user_id AND later.practiced_at >= w.ends AND later.practiced_at < w.ends + interval '7 days'
    )) AS returned_within_next_week
  FROM windows w
  LEFT JOIN practice_activity a ON a.practiced_at >= w.starts AND a.practiced_at < w.ends
  GROUP BY w.period
)
SELECT w.period, s.started AS stacks_started, s.completed AS stacks_completed,
  round(s.completed::numeric / nullif(s.started, 0), 3) AS stack_completion_rate,
  d.due_answers, d.due_recalled,
  round(d.due_recalled::numeric / nullif(d.due_answers, 0), 3) AS due_recall_rate,
  round(d.due_answers::numeric / nullif(d.active_learners, 0), 2) AS due_answers_per_active_learner,
  r.cohort_learners, r.returned_within_next_week,
  CASE WHEN now() >= w.ends + interval '7 days'
    THEN round(r.returned_within_next_week::numeric / nullif(r.cohort_learners, 0), 3)
    ELSE NULL END AS seven_day_return_rate
FROM windows w
JOIN session_counts s USING (period)
JOIN due_counts d USING (period)
JOIN returns r USING (period)
ORDER BY w.starts;

-- Learning sessions cover practice stacks, not knowledge-map range completion.
-- practice_activity records answered due words but not the full due backlog;
-- due_recall_rate measures successful due answers, not all due words cleared.
