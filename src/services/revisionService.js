import { supabase } from '../lib/supabase'
import { getVocabulary } from './vocabularyService'
import { getKanji, markKanjiStudied } from './kanjiService'
import { getSentences } from './sentenceService'
import { getGrammar } from './grammarService'
import { calculateNextReview } from '../utils/spacedRepetition'

function getLocalDateString(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

// Convert any module entry into a unified Flashcard object with its spaced-repetition progress
function attachProgress(items, itemType, progressMap) {
  const now = Date.now()

  return items.map((item) => {
    const progress = progressMap.get(`${itemType}:${item.id}`) || {
      ease_factor: 2.5,
      interval_days: 0,
      repetitions: 0,
      lapses: 0,
      next_review_at: new Date(0).toISOString(),
      last_reviewed_at: null,
    }

    const isDue = new Date(progress.next_review_at).getTime() <= now

    return {
      id: item.id,
      item_type: itemType,
      data: item,
      progress,
      isDue,
    }
  })
}

function buildItemTitle(itemType, item) {
  if (!item) return 'Deleted item'
  if (itemType === 'vocabulary') return `${item.japanese_word} (${item.primary_meaning})`
  if (itemType === 'kanji') return `${item.character} — ${item.primary_meaning}`
  if (itemType === 'sentence') return item.japanese_sentence
  if (itemType === 'grammar') return `${item.pattern} — ${item.meaning}`
  return 'Item'
}

// Load all cards, due queues, and recent revision history across all 4 modules
export async function getRevisionData(userId) {
  const [
    vocabulary,
    kanji,
    sentences,
    grammar,
    progressRes,
    historyRes,
  ] = await Promise.all([
    getVocabulary(userId),
    getKanji(userId),
    getSentences(userId),
    getGrammar(userId),
    supabase.from('learning_progress').select('*').eq('user_id', userId),
    supabase
      .from('revision_history')
      .select('*')
      .eq('user_id', userId)
      .order('reviewed_at', { ascending: false })
      .limit(30),
  ])

  if (progressRes.error) throw progressRes.error
  if (historyRes.error) throw historyRes.error

  const progressMap = new Map()
  for (const row of progressRes.data || []) {
    progressMap.set(`${row.item_type}:${row.item_id}`, row)
  }

  const decks = {
    vocabulary: attachProgress(vocabulary, 'vocabulary', progressMap),
    kanji: attachProgress(kanji, 'kanji', progressMap),
    sentences: attachProgress(sentences, 'sentence', progressMap),
    grammar: attachProgress(grammar, 'grammar', progressMap),
  }

  // Build quick lookup so Revision History can show readable Japanese titles
  const itemLookup = new Map()
  vocabulary.forEach((v) => itemLookup.set(`vocabulary:${v.id}`, v))
  kanji.forEach((k) => itemLookup.set(`kanji:${k.id}`, k))
  sentences.forEach((s) => itemLookup.set(`sentence:${s.id}`, s))
  grammar.forEach((g) => itemLookup.set(`grammar:${g.id}`, g))

  const history = (historyRes.data || []).map((entry) => ({
    ...entry,
    label: buildItemTitle(
      entry.item_type,
      itemLookup.get(`${entry.item_type}:${entry.item_id}`)
    ),
  }))

  return { decks, history }
}

// Update the user's daily learning streak in profiles
async function updateDailyStreak(userId) {
  const { data: profile } = await supabase
    .from('profiles')
    .select('current_streak, longest_streak, last_study_date')
    .eq('id', userId)
    .single()

  if (!profile) return

  const today = getLocalDateString()
  const yesterdayDate = new Date()
  yesterdayDate.setDate(yesterdayDate.getDate() - 1)
  const yesterday = getLocalDateString(yesterdayDate)

  let nextStreak = profile.current_streak || 0
  if (profile.last_study_date === today) {
    nextStreak = Math.max(1, nextStreak)
  } else if (profile.last_study_date === yesterday) {
    nextStreak = nextStreak + 1
  } else {
    nextStreak = 1
  }

  const nextLongest = Math.max(profile.longest_streak || 0, nextStreak)

  await supabase
    .from('profiles')
    .update({
      current_streak: nextStreak,
      longest_streak: nextLongest,
      last_study_date: today,
    })
    .eq('id', userId)
}

// Save a flashcard review rating (again / hard / good / easy)
export async function submitReview(userId, card, rating) {
  const next = calculateNextReview(card.progress, rating)

  // 1. Upsert learning_progress schedule
  const { error: progressError } = await supabase
    .from('learning_progress')
    .upsert(
      {
        user_id: userId,
        item_type: card.item_type,
        item_id: card.id,
        ease_factor: next.ease_factor,
        interval_days: next.interval_days,
        repetitions: next.repetitions,
        lapses: next.lapses,
        next_review_at: next.next_review_at,
        last_reviewed_at: next.last_reviewed_at,
      },
      { onConflict: 'user_id,item_type,item_id' }
    )

  if (progressError) throw progressError

  // 2. Append to revision_history log
  const { error: historyError } = await supabase
    .from('revision_history')
    .insert({
      user_id: userId,
      item_type: card.item_type,
      item_id: card.id,
      rating,
      previous_interval: next.previous_interval,
      new_interval: next.interval_days,
    })

  if (historyError) throw historyError

  // 3. Update daily streak (and mark Kanji as recently studied if applicable)
  await updateDailyStreak(userId)
  if (card.item_type === 'kanji') {
    await markKanjiStudied(userId, card.id)
  }

  return next
}