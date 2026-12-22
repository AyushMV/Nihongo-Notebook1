// SM-2 inspired Spaced Repetition algorithm used across Vocabulary, Kanji, Sentences & Grammar
export function calculateNextReview(progress, rating) {
  const prevEase = Number(progress?.ease_factor ?? 2.5)
  const prevInterval = Number(progress?.interval_days ?? 0)
  const prevReps = Number(progress?.repetitions ?? 0)
  const prevLapses = Number(progress?.lapses ?? 0)

  let easeFactor = prevEase
  let intervalDays = prevInterval
  let repetitions = prevReps
  let lapses = prevLapses

  if (rating === 'again') {
    repetitions = 0
    intervalDays = 0
    lapses = prevLapses + 1
    easeFactor = Math.max(1.3, Number((prevEase - 0.2).toFixed(2)))
  } else if (rating === 'hard') {
    repetitions = Math.max(1, prevReps)
    intervalDays =
      prevInterval <= 0 ? 1 : Math.max(1, Math.round(prevInterval * 1.2))
    easeFactor = Math.max(1.3, Number((prevEase - 0.15).toFixed(2)))
  } else if (rating === 'good') {
    if (prevReps === 0) {
      intervalDays = 1
    } else if (prevReps === 1) {
      intervalDays = 6
    } else {
      intervalDays = Math.max(1, Math.round(prevInterval * prevEase))
    }
    repetitions = prevReps + 1
  } else if (rating === 'easy') {
    if (prevReps === 0) {
      intervalDays = 4
    } else {
      intervalDays = Math.max(
        prevInterval + 1,
        Math.round(prevInterval * prevEase * 1.3)
      )
    }
    repetitions = prevReps + 1
    easeFactor = Number((prevEase + 0.15).toFixed(2))
  }

  const nextDate = new Date()
  if (intervalDays === 0) {
    // Re-study soon (10 minutes) if rated "Again"
    nextDate.setMinutes(nextDate.getMinutes() + 10)
  } else {
    nextDate.setDate(nextDate.getDate() + intervalDays)
  }

  return {
    ease_factor: easeFactor,
    interval_days: intervalDays,
    repetitions,
    lapses,
    next_review_at: nextDate.toISOString(),
    last_reviewed_at: new Date().toISOString(),
    previous_interval: prevInterval,
  }
}

// Human-friendly interval label shown on rating buttons (e.g. "Now", "1d", "6d", "1mo")
export function formatInterval(days) {
  if (days <= 0) return 'Now'
  if (days === 1) return '1d'
  if (days < 30) return `${days}d`
  const months = Math.round(days / 30)
  return `${months}mo`
}