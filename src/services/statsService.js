import { supabase } from '../lib/supabase'

const JLPT_LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1']

function getLocalDateString(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export async function getDashboardAndStats(userId) {
  const [
    profileRes,
    vocabRes,
    kanjiRes,
    sentencesRes,
    grammarRes,
    progressRes,
    historyRes,
  ] = await Promise.all([
    supabase
      .from('profiles')
      .select('display_name, daily_goal, current_streak, longest_streak, last_study_date')
      .eq('id', userId)
      .single(),
    supabase
      .from('vocabulary')
      .select('id, japanese_word, hiragana, primary_meaning, jlpt_level, status, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    supabase
      .from('kanji')
      .select('id, character, primary_meaning, jlpt_level, status, last_studied_at, created_at')
      .eq('user_id', userId)
      .order('last_studied_at', { ascending: false, nullsFirst: false }),
    supabase
      .from('sentences')
      .select('id, jlpt_level, status')
      .eq('user_id', userId),
    supabase
      .from('grammar')
      .select('id, jlpt_level, status')
      .eq('user_id', userId),
    supabase
      .from('learning_progress')
      .select('item_type, item_id, next_review_at')
      .eq('user_id', userId),
    supabase
      .from('revision_history')
      .select('rating, reviewed_at')
      .eq('user_id', userId)
      .order('reviewed_at', { ascending: false }),
  ])

  if (vocabRes.error) throw vocabRes.error
  if (kanjiRes.error) throw kanjiRes.error
  if (sentencesRes.error) throw sentencesRes.error
  if (grammarRes.error) throw grammarRes.error
  if (progressRes.error) throw progressRes.error
  if (historyRes.error) throw historyRes.error

  const profile = profileRes.data || {}
  const vocabulary = vocabRes.data || []
  const kanji = kanjiRes.data || []
  const sentences = sentencesRes.data || []
  const grammar = grammarRes.data || []
  const progressRows = progressRes.data || []
  const historyRows = historyRes.data || []

  // Count pending revisions across all active items (matches RevisionPage exactly)
  const now = Date.now()
  const progressMap = new Map()
  progressRows.forEach((row) =>
    progressMap.set(`${row.item_type}:${row.item_id}`, row)
  )

  const allItems = [
    ...vocabulary.map((v) => ({ type: 'vocabulary', id: v.id })),
    ...kanji.map((k) => ({ type: 'kanji', id: k.id })),
    ...sentences.map((s) => ({ type: 'sentence', id: s.id })),
    ...grammar.map((g) => ({ type: 'grammar', id: g.id })),
  ]

  const pendingRevision = allItems.filter((item) => {
    const prog = progressMap.get(`${item.type}:${item.id}`)
    if (!prog) return true
    return new Date(prog.next_review_at).getTime() <= now
  }).length

  // Calculate effective daily streak (resets to 0 if last study was before yesterday)
  const todayStr = getLocalDateString()
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  const yesterdayStr = getLocalDateString(yesterday)

  const streakIsActive =
    profile.last_study_date === todayStr ||
    profile.last_study_date === yesterdayStr
  const dailyStreak = streakIsActive ? profile.current_streak || 0 : 0

  // JLPT N5-N1 breakdown across all 4 modules
  const jlptBreakdown = JLPT_LEVELS.map((level) => {
    const vCount = vocabulary.filter((x) => x.jlpt_level === level).length
    const kCount = kanji.filter((x) => x.jlpt_level === level).length
    const sCount = sentences.filter((x) => x.jlpt_level === level).length
    const gCount = grammar.filter((x) => x.jlpt_level === level).length
    return {
      level,
      vocabulary: vCount,
      kanji: kCount,
      sentences: sCount,
      grammar: gCount,
      total: vCount + kCount + sCount + gCount,
    }
  })

  // Last 7 days review bar chart data
  const last7Days = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const key = getLocalDateString(d)
    const dayLabel = d.toLocaleDateString(undefined, { weekday: 'short' })
    last7Days.push({ key, label: dayLabel, count: 0 })
  }
  const dayLookup = new Map(last7Days.map((d) => [d.key, d]))

  const ratingCounts = { again: 0, hard: 0, good: 0, easy: 0 }
  let reviewsToday = 0

  for (const row of historyRows) {
    if (ratingCounts[row.rating] !== undefined) {
      ratingCounts[row.rating] += 1
    }
    const rowDate = getLocalDateString(new Date(row.reviewed_at))
    if (rowDate === todayStr) reviewsToday += 1
    if (dayLookup.has(rowDate)) {
      dayLookup.get(rowDate).count += 1
    }
  }

  return {
    profile: {
      displayName: profile.display_name || '',
      dailyGoal: profile.daily_goal || 20,
      dailyStreak,
      longestStreak: profile.longest_streak || 0,
    },
    stats: {
      totalVocabulary: vocabulary.length,
      wordsLearned: vocabulary.filter((w) => w.status === 'learned').length,
      totalKanji: kanji.length,
      kanjiLearned: kanji.filter((k) => k.status === 'learned').length,
      totalSentences: sentences.length,
      sentencesLearned: sentences.filter((s) => s.status === 'learned').length,
      totalGrammar: grammar.length,
      grammarLearned: grammar.filter((g) => g.status === 'learned').length,
      pendingRevision,
      dailyStreak,
      totalReviews: historyRows.length,
      reviewsToday,
    },
    recentVocabulary: vocabulary.slice(0, 5),
    recentKanji: kanji.slice(0, 6),
    jlptBreakdown,
    last7Days,
    ratingCounts,
  }
}