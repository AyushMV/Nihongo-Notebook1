import { supabase } from '../lib/supabase'

function toNullable(value) {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

// Fetch each sentence together with its linked vocabulary words and grammar patterns
const SENTENCE_FULL_SELECT = `
  *,
  sentence_vocabulary (
    id,
    vocabulary_id,
    vocabulary (
      id,
      japanese_word,
      hiragana,
      primary_meaning
    )
  ),
  sentence_grammar (
    id,
    grammar_id,
    grammar (
      id,
      pattern,
      meaning
    )
  )
`

export async function getSentences(userId) {
  const { data, error } = await supabase
    .from('sentences')
    .select(SENTENCE_FULL_SELECT)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data || []
}

async function getSentenceById(userId, sentenceId) {
  const { data, error } = await supabase
    .from('sentences')
    .select(SENTENCE_FULL_SELECT)
    .eq('id', sentenceId)
    .eq('user_id', userId)
    .single()

  if (error) throw error
  return data
}

// Lightweight list of grammar patterns so sentences can link to them right away
export async function getGrammarOptions(userId) {
  const { data, error } = await supabase
    .from('grammar')
    .select('id, pattern, meaning')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data || []
}

async function syncSentenceLinks(userId, sentenceId, formData) {
  const uniqueVocabIds = [...new Set(formData.vocabulary_ids || [])]
  if (uniqueVocabIds.length > 0) {
    const { error } = await supabase.from('sentence_vocabulary').insert(
      uniqueVocabIds.map((vocabularyId) => ({
        user_id: userId,
        sentence_id: sentenceId,
        vocabulary_id: vocabularyId,
      }))
    )
    if (error) throw error
  }

  const uniqueGrammarIds = [...new Set(formData.grammar_ids || [])]
  if (uniqueGrammarIds.length > 0) {
    const { error } = await supabase.from('sentence_grammar').insert(
      uniqueGrammarIds.map((grammarId) => ({
        user_id: userId,
        sentence_id: sentenceId,
        grammar_id: grammarId,
      }))
    )
    if (error) throw error
  }
}

export async function createSentence(userId, formData) {
  const payload = {
    user_id: userId,
    japanese_sentence: formData.japanese_sentence.trim(),
    hiragana: toNullable(formData.hiragana),
    romaji: toNullable(formData.romaji),
    english_translation: formData.english_translation.trim(),
    marathi_translation: toNullable(formData.marathi_translation),
    grammar_explanation: toNullable(formData.grammar_explanation),
    notes: toNullable(formData.notes),
    difficulty_level: formData.difficulty_level || 'beginner',
    jlpt_level: toNullable(formData.jlpt_level),
    status: formData.status || 'learning',
  }

  const { data: created, error } = await supabase
    .from('sentences')
    .insert(payload)
    .select('id')
    .single()

  if (error) throw error

  await syncSentenceLinks(userId, created.id, formData)

  // Enroll in spaced-repetition revision
  await supabase.from('learning_progress').insert({
    user_id: userId,
    item_type: 'sentence',
    item_id: created.id,
  })

  return getSentenceById(userId, created.id)
}

export async function updateSentence(userId, sentenceId, formData) {
  const payload = {
    japanese_sentence: formData.japanese_sentence.trim(),
    hiragana: toNullable(formData.hiragana),
    romaji: toNullable(formData.romaji),
    english_translation: formData.english_translation.trim(),
    marathi_translation: toNullable(formData.marathi_translation),
    grammar_explanation: toNullable(formData.grammar_explanation),
    notes: toNullable(formData.notes),
    difficulty_level: formData.difficulty_level || 'beginner',
    jlpt_level: toNullable(formData.jlpt_level),
    status: formData.status || 'learning',
  }

  const { error } = await supabase
    .from('sentences')
    .update(payload)
    .eq('id', sentenceId)
    .eq('user_id', userId)

  if (error) throw error

  // Replace linked vocabulary & grammar rows cleanly
  await Promise.all([
    supabase
      .from('sentence_vocabulary')
      .delete()
      .eq('sentence_id', sentenceId)
      .eq('user_id', userId),
    supabase
      .from('sentence_grammar')
      .delete()
      .eq('sentence_id', sentenceId)
      .eq('user_id', userId),
  ])

  await syncSentenceLinks(userId, sentenceId, formData)

  return getSentenceById(userId, sentenceId)
}

export async function updateSentenceStatus(userId, sentenceId, status) {
  const { error } = await supabase
    .from('sentences')
    .update({ status })
    .eq('id', sentenceId)
    .eq('user_id', userId)

  if (error) throw error
}

export async function deleteSentence(userId, sentenceId) {
  const { error } = await supabase
    .from('sentences')
    .delete()
    .eq('id', sentenceId)
    .eq('user_id', userId)

  if (error) throw error

  await supabase
    .from('learning_progress')
    .delete()
    .eq('user_id', userId)
    .eq('item_type', 'sentence')
    .eq('item_id', sentenceId)
}