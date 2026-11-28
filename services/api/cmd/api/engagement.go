package main

import (
	"errors"
	"net/http"
	"strings"
	"time"
	_ "time/tzdata"

	"github.com/jackc/pgx/v5"
)

type userPreferences struct {
	DailyGoal int    `json:"dailyGoal"`
	TimeZone  string `json:"timeZone"`
}

func (a *app) loadUserPreferences(r *http.Request, userID string) (userPreferences, error) {
	var preferences userPreferences
	err := a.db.QueryRow(r.Context(), `SELECT daily_goal,time_zone FROM user_profiles WHERE user_id=$1`, userID).
		Scan(&preferences.DailyGoal, &preferences.TimeZone)
	if errors.Is(err, pgx.ErrNoRows) {
		return userPreferences{DailyGoal: 10, TimeZone: "Europe/Amsterdam"}, nil
	}
	return preferences, err
}

func localDayBounds(now time.Time, zone string) (time.Time, time.Time, error) {
	location, err := time.LoadLocation(zone)
	if err != nil {
		return time.Time{}, time.Time{}, err
	}
	local := now.In(location)
	start := time.Date(local.Year(), local.Month(), local.Day(), 0, 0, 0, 0, location)
	return start, start.AddDate(0, 0, 1), nil
}

func (a *app) profilePreferencesHandler(w http.ResponseWriter, r *http.Request) {
	var payload struct {
		DailyGoal *int    `json:"dailyGoal"`
		TimeZone  *string `json:"timeZone"`
	}
	if !readJSON(w, r, &payload) {
		return
	}
	if payload.DailyGoal == nil && payload.TimeZone == nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "preference_required"})
		return
	}
	if payload.DailyGoal != nil && *payload.DailyGoal != 5 && *payload.DailyGoal != 10 && *payload.DailyGoal != 20 {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid_daily_goal"})
		return
	}
	if payload.TimeZone != nil {
		zone := strings.TrimSpace(*payload.TimeZone)
		if len(zone) > 64 || (zone != "UTC" && !strings.Contains(zone, "/")) {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid_time_zone"})
			return
		}
		if _, err := time.LoadLocation(zone); err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid_time_zone"})
			return
		}
		*payload.TimeZone = zone
	}
	user := currentUser(r.Context())
	var goalValue, zoneValue any
	if payload.DailyGoal != nil {
		goalValue = *payload.DailyGoal
	}
	if payload.TimeZone != nil {
		zoneValue = *payload.TimeZone
	}
	var current userPreferences
	err := a.db.QueryRow(r.Context(), `
		UPDATE user_profiles SET daily_goal=COALESCE($2,daily_goal),time_zone=COALESCE($3,time_zone),updated_at=now()
		WHERE user_id=$1 RETURNING daily_goal,time_zone
	`, user.ID, goalValue, zoneValue).Scan(&current.DailyGoal, &current.TimeZone)
	if errors.Is(err, pgx.ErrNoRows) {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "profile_not_found"})
		return
	}
	if err != nil {
		a.serverError(w, "save preferences", err)
		return
	}
	writeJSON(w, http.StatusOK, current)
}

func (a *app) weeklyProgressHandler(w http.ResponseWriter, r *http.Request) {
	user := currentUser(r.Context())
	preferences, err := a.loadUserPreferences(r, user.ID)
	if err != nil {
		a.serverError(w, "load weekly preferences", err)
		return
	}
	location, err := time.LoadLocation(preferences.TimeZone)
	if err != nil {
		a.serverError(w, "load time zone", err)
		return
	}
	today := time.Now().In(location)
	first := time.Date(today.Year(), today.Month(), today.Day(), 0, 0, 0, 0, location).AddDate(0, 0, -6)
	rows, err := a.db.Query(r.Context(), `
		SELECT to_char(practiced_at AT TIME ZONE $2,'YYYY-MM-DD'), count(DISTINCT word_key)
		FROM practice_activity WHERE user_id=$1 AND practiced_at >= $3
		GROUP BY 1
	`, user.ID, preferences.TimeZone, first)
	if err != nil {
		a.serverError(w, "load weekly activity", err)
		return
	}
	defer rows.Close()
	counts := map[string]int{}
	for rows.Next() {
		var date string
		var count int
		if err := rows.Scan(&date, &count); err != nil {
			a.serverError(w, "scan weekly activity", err)
			return
		}
		counts[date] = count
	}
	if err := rows.Err(); err != nil {
		a.serverError(w, "iterate weekly activity", err)
		return
	}
	days := make([]map[string]any, 0, 7)
	for i := 0; i < 7; i++ {
		date := first.AddDate(0, 0, i).Format("2006-01-02")
		days = append(days, map[string]any{"date": date, "distinctWords": counts[date]})
	}
	w.Header().Set("Cache-Control", "no-store")
	writeJSON(w, http.StatusOK, map[string]any{"timeZone": preferences.TimeZone, "days": days})
}
