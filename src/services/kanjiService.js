import { supabase } from '../lib/supabase'

function toNullable(value) {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

function toPositiveIntOrNull(value) {
  if (value === '' || value === null || value === undefined) return null
  const num = Number(value)
  return Number.isInteger(num) && num > 0 ? num : null
}

// Reusable select statement that pulls Kanji + meanings + readings + linked vocabulary
const KANJI_FULL_SELECT = `
  *,
  kanji_meanings (
    id,
    meaning
  ),
  kanji_readings (
    id,
    reading_type,
    reading,
    hiragana,
    romaji
  ),
  vocabulary_kanji (
    id,
    vocabulary_id,
    vocabulary (
      id,
      japanese_word,
      hiragana,
      primary_meaning
    )
  )
`

// Fetch all Kanji for the signed-in user
export async function getKanji(userId) {
  const { data, error } = await supabase
    .from('kanji')
    .select(KANJI_FULL_SELECT)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data || []
}

// Fetch a single Kanji with all related tables
async function getKanjiById(userId, kanjiId) {
  const { data, error } = await supabase
    .from('kanji')
    .select(KANJI_FULL_SELECT)
    .eq('id', kanjiId)
    .eq('user_id', userId)
    .single()

  if (error) throw error
  return data
}

// Helper to save child meanings, readings, and vocabulary links for a Kanji
async function syncKanjiChildren(userId, kanjiId, formData) {
  // 1. Additional meanings
  const meaningsToInsert = (formData.additional_meanings || [])
    .map((m) => m.trim())
    .filter(Boolean)
    .map((meaning) => ({
      user_id: userId,
      kanji_id: kanjiId,
      meaning,
    }))

  if (meaningsToInsert.length > 0) {
    const { error } = await supabase
      .from('kanji_meanings')
      .insert(meaningsToInsert)
    if (error) throw error
  }

  // 2. Onyomi & Kunyomi readings (with Hiragana and Romaji)
  const readingsToInsert = (formData.readings || [])
    .filter((r) => r.reading?.trim())
    .map((r) => ({
      user_id: userId,
      kanji_id: kanjiId,
      reading_type: r.reading_type === 'kunyomi' ? 'kunyomi' : 'onyomi',
      reading: r.reading.trim(),
      hiragana: toNullable(r.hiragana),
      romaji: toNullable(r.romaji),
    }))

  if (readingsToInsert.length > 0) {
    const { error } = await supabase
      .from('kanji_readings')
      .insert(readingsToInsert)
    if (error) throw error
  }

  // 3. Linked vocabulary words (Many-to-Many via vocabulary_kanji)
  const uniqueVocabIds = [...new Set(formData.vocabulary_ids || [])]
  if (uniqueVocabIds.length > 0) {
    const linksToInsert = uniqueVocabIds.map((vocabularyId) => ({
      user_id: userId,
      kanji_id: kanjiId,
      vocabulary_id: vocabularyId,
    }))

    const { error } = await supabase
      .from('vocabulary_kanji')
      .insert(linksToInsert)
    if (error) throw error
  }
}

// Create a new Kanji entry + child records + spaced-repetition enrollment
export async function createKanji(userId, formData) {
  const payload = {
    user_id: userId,
    character: formData.character.trim(),
    primary_meaning: formData.primary_meaning.trim(),
    stroke_count: toPositiveIntOrNull(formData.stroke_count),
    radical: toNullable(formData.radical),
    jlpt_level: toNullable(formData.jlpt_level),
    example_sentences: toNullable(formData.example_sentences),
    stroke_order_url: toNullable(formData.stroke_order_url),
    notes: toNullable(formData.notes),
    status: formData.status || 'learning',
    last_studied_at: new Date().toISOString(),
  }

  const { data: created, error } = await supabase
    .from('kanji')
    .insert(payload)
    .select('id')
    .single()

  if (error) {
    if (error.code === '23505') {
      throw new Error(`The Kanji "${payload.character}" is already in your notebook.`)
    }
    throw error
  }

  await syncKanjiChildren(userId, created.id, formData)

  // Enroll in spaced repetition
  await supabase.from('learning_progress').insert({
    user_id: userId,
    item_type: 'kanji',
    item_id: created.id,
  })

  return getKanjiById(userId, created.id)
}

// Update an existing Kanji entry and sync its meanings, readings, and vocabulary links
export async function updateKanji(userId, kanjiId, formData) {
  const payload = {
    character: formData.character.trim(),
    primary_meaning: formData.primary_meaning.trim(),
    stroke_count: toPositiveIntOrNull(formData.stroke_count),
    radical: toNullable(formData.radical),
    jlpt_level: toNullable(formData.jlpt_level),
    example_sentences: toNullable(formData.example_sentences),
    stroke_order_url: toNullable(formData.stroke_order_url),
    notes: toNullable(formData.notes),
    status: formData.status || 'learning',
  }

  const { error } = await supabase
    .from('kanji')
    .update(payload)
    .eq('id', kanjiId)
    .eq('user_id', userId)

  if (error) {
    if (error.code === '23505') {
      throw new Error(`The Kanji "${payload.character}" is already in your notebook.`)
    }
    throw error
  }

  // Clear old child rows and re-insert updated lists cleanly
  await Promise.all([
    supabase.from('kanji_meanings').delete().eq('kanji_id', kanjiId).eq('user_id', userId),
    supabase.from('kanji_readings').delete().eq('kanji_id', kanjiId).eq('user_id', userId),
    supabase.from('vocabulary_kanji').delete().eq('kanji_id', kanjiId).eq('user_id', userId),
  ])

  await syncKanjiChildren(userId, kanjiId, formData)

  return getKanjiById(userId, kanjiId)
}

// Quick status update (and mark as recently studied)
export async function updateKanjiStatus(userId, kanjiId, status) {
  const { error } = await supabase
    .from('kanji')
    .update({ status, last_studied_at: new Date().toISOString() })
    .eq('id', kanjiId)
    .eq('user_id', userId)

  if (error) throw error
}

// Mark a Kanji as recently studied (used when opening detail/flashcards)
export async function markKanjiStudied(userId, kanjiId) {
  await supabase
    .from('kanji')
    .update({ last_studied_at: new Date().toISOString() })
    .eq('id', kanjiId)
    .eq('user_id', userId)
}

// Delete a Kanji entry + remove its spaced-repetition progress
export async function deleteKanji(userId, kanjiId) {
  const { error } = await supabase
    .from('kanji')
    .delete()
    .eq('id', kanjiId)
    .eq('user_id', userId)

  if (error) throw error

  await supabase
    .from('learning_progress')
    .delete()
    .eq('user_id', userId)
    .eq('item_type', 'kanji')
    .eq('item_id', kanjiId)
}