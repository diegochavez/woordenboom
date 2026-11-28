package main

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log/slog"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

func TestLocalDayBoundsRespectAmsterdamDST(t *testing.T) {
	tests := []struct {
		name      string
		now       time.Time
		wantHours time.Duration
	}{
		{"spring", time.Date(2026, 3, 29, 12, 0, 0, 0, time.UTC), 23 * time.Hour},
		{"autumn", time.Date(2026, 10, 25, 12, 0, 0, 0, time.UTC), 25 * time.Hour},
		{"ordinary", time.Date(2026, 11, 28, 12, 0, 0, 0, time.UTC), 24 * time.Hour},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			start, end, err := localDayBounds(test.now, "Europe/Amsterdam")
			if err != nil || end.Sub(start) != test.wantHours {
				t.Fatalf("wanted %v local day, got %v (%v)", test.wantHours, end.Sub(start), err)
			}
		})
	}
}

func TestPreferencesAndLocalDayCounts(t *testing.T) {
	url := os.Getenv("TEST_DATABASE_URL")
	if url == "" {
		t.Skip("requires release-9500 database")
	}
	ctx := context.Background()
	db, err := pgxpool.New(ctx, url)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	var userID string
	if err := db.QueryRow(ctx, `INSERT INTO users(email) VALUES($1) RETURNING id::text`, fmt.Sprintf("engagement-qa-%d@example.test", time.Now().UnixNano())).Scan(&userID); err != nil {
		t.Fatal(err)
	}
	defer db.Exec(ctx, `DELETE FROM users WHERE id=$1`, userID)
	if _, err := db.Exec(ctx, `INSERT INTO user_profiles(user_id,display_name,age_range) VALUES($1,'Tester','25-34')`, userID); err != nil {
		t.Fatal(err)
	}
	a := &app{config: config{vocabularyBatch: "release-9500"}, db: db, logger: slog.New(slog.NewTextHandler(io.Discard, nil))}
	request := func(body string) *httptest.ResponseRecorder {
		r := httptest.NewRequest("PATCH", "/profile/preferences", strings.NewReader(body))
		r = r.WithContext(context.WithValue(ctx, userContextKey, authUser{ID: userID}))
		w := httptest.NewRecorder()
		a.profilePreferencesHandler(w, r)
		return w
	}
	if w := request(`{"dailyGoal":7}`); w.Code != 400 {
		t.Fatalf("unsupported daily goal must fail: %s", w.Body.String())
	}
	if w := request(`{"dailyGoal":5,"timeZone":"America/New_York"}`); w.Code != 200 {
		t.Fatalf("preferences update: %s", w.Body.String())
	}
	start, _, err := localDayBounds(time.Now(), "America/New_York")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(ctx, `INSERT INTO practice_activity(user_id,word_key,practiced_at) VALUES($1,'test-word',$2),($1,'test-word',$3)`, userID, start.Add(-time.Second), start); err != nil {
		t.Fatal(err)
	}
	r := httptest.NewRequest("GET", "/progress/summary", nil).WithContext(context.WithValue(ctx, userContextKey, authUser{ID: userID}))
	w := httptest.NewRecorder()
	a.progressSummaryHandler(w, r)
	var summary struct {
		DailyGoal, DailyDone int
		TimeZone             string
	}
	if w.Code != 200 || json.Unmarshal(w.Body.Bytes(), &summary) != nil || summary.DailyGoal != 5 || summary.DailyDone != 1 || summary.TimeZone != "America/New_York" {
		t.Fatalf("local daily total or preference mismatch: %s", w.Body.String())
	}
}
