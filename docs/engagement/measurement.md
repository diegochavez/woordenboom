# Engagement beta measurement

Use build 5 (pronunciation and completion feedback) and build 6 (weekly progress,
goals, reminders) as the phase boundaries. Record the dates when each build becomes
available to testers. Compare equal seven-day windows after each release; exclude
internal test accounts and allow a full seven days before reading return results.

| Measure | Definition | Source |
| --- | --- | --- |
| Stack completion | Completed `learning_sessions` divided by sessions started in the window. Count each session once. | `learning_sessions.started_at`, `completed_at` |
| Due reviews answered | Distinct due words answered per active learner in the window. This is a volume measure, not the percentage of the entire due queue cleared. | `practice_activity.was_due`, `word_key`, `user_id` |
| Seven-day return | Among learners who complete a stack on day 0, the share completing another stack on a later local day within seven days. | `learning_sessions.completed_at` and `user_profiles.time_zone` |
| Daily goal reached | Learner-days with at least `daily_goal` distinct words practiced. | `practice_activity`, `user_profiles.daily_goal`, `time_zone` |

`practice_activity` is written in the same transaction as every saved session or
knowledge-map answer. Repeating one word on the same local day counts once toward
the goal. Each event also records whether the word was due immediately before that
answer and whether it was recalled.

Historical progress rows contain only the last answer time. Migration 17 seeds that
last known day for the seven-day display, but cannot recover earlier map answers or
whether those answers were due. The due-review measure starts at the phase 2 API
deployment; do not present a pre-deployment comparison for it. For the before/after
seven-day return comparison, use completed stacks only so the definition is stable
across both phases.

Ask a few beta testers after each build: “Was the Dutch pronunciation clear?”,
“Did the end-of-stack summary help you decide what to do next?”, and, after build 6,
“Was the optional reminder useful and well timed?” Record the build number with
each response. Do not use a streak or reward count as a proxy for learning.
