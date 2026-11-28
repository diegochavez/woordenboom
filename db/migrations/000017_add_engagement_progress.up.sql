ALTER TABLE user_profiles ADD COLUMN time_zone TEXT NOT NULL DEFAULT 'Europe/Amsterdam';

-- Keep an event for each saved answer. The existing progress row only remembers
-- the most recent answer and cannot reconstruct earlier days of practice.
CREATE TABLE practice_activity (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    word_key TEXT NOT NULL,
    was_due BOOLEAN NOT NULL DEFAULT false,
    was_correct BOOLEAN NOT NULL DEFAULT false,
    practiced_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX practice_activity_user_time_idx ON practice_activity(user_id, practiced_at DESC);

-- Older map answers have no event history. Seed their last known practice day;
-- earlier days cannot be reconstructed and are intentionally left blank.
INSERT INTO practice_activity(user_id, word_key, practiced_at)
SELECT user_id, word_key, last_seen_at FROM user_word_progress
WHERE last_seen_at IS NOT NULL AND correct_count + wrong_count > 0;
