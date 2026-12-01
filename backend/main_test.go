package main

import "testing"

func TestOverlapsUsesHalfOpenIntervals(t *testing.T) {
  if !overlaps("09:00", "10:00", "09:30", "11:00") { t.Fatal("expected overlapping intervals") }
  if overlaps("09:00", "10:00", "10:00", "11:00") { t.Fatal("adjacent intervals must be allowed") }
}

func TestTimeAndDateValidation(t *testing.T) {
  if !isValidDate("2099-05-01") || isValidDate("01/05/2099") { t.Fatal("date validation failed") }
  if !isValidTime("09:30") || isValidTime("9:30") || isValidTime("25:00") { t.Fatal("time validation failed") }
}
