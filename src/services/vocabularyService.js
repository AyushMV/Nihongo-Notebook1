import { supabase } from '../lib/supabase'

// Helper to convert empty form strings into null for PostgreSQL
function toNullable(value) {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

// Fetch all vocabulary words for the signed-in user (including extra meanings)
export async function getVocabulary(userId) {
  const { data, error } = await supabase
    .from('vocabulary')
    .select(
      `
      *,
      vocabulary_meanings (
        id,
        meaning,
        language,
        is_primary
      )
    `
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data || []
}

// Create a new vocabulary word, its extra meanings, and enroll it in spaced repetition
export async function createVocabulary(userId, formData) {
  const wordPayload = {
    user_id: userId,
    japanese_word: formData.japanese_word.trim(),
    hiragana: formData.hiragana.trim(),
    primary_meaning: formData.primary_meaning.trim(),
    kanji: toNullable(formData.kanji),
    romaji: toNullable(formData.romaji),
    marathi_meaning: toNullable(formData.marathi_meaning),
    word_type: formData.word_type || 'noun',
    jlpt_level: toNullable(formData.jlpt_level),
    example_sentence: toNullable(formData.example_sentence),
    example_translation: toNullable(formData.example_translation),
    notes: toNullable(formData.notes),
    tags: formData.tags || [],
    status: formData.status || 'learning',
  }

  const { data: createdWord, error: insertError } = await supabase
    .from('vocabulary')
    .insert(wordPayload)
    .select()
    .single()

  if (insertError) throw insertError

  // Insert any additional meanings into vocabulary_meanings
  const validExtraMeanings = (formData.additional_meanings || [])
    .map((item) => ({
      user_id: userId,
      vocabulary_id: createdWord.id,
      meaning: item.meaning?.trim(),
      language: item.language || 'en',
      is_primary: false,
    }))
    .filter((item) => Boolean(item.meaning))

  let savedMeanings = []
  if (validExtraMeanings.length > 0) {
    const { data: meaningsData, error: meaningsError } = await supabase
      .from('vocabulary_meanings')
      .insert(validExtraMeanings)
      .select()

    if (meaningsError) throw meaningsError
    savedMeanings = meaningsData || []
  }

  // Automatically create a spaced-repetition progress entry for flashcards
  await supabase.from('learning_progress').insert({
    user_id: userId,
    item_type: 'vocabulary',
    item_id: createdWord.id,
  })

  return { ...createdWord, vocabulary_meanings: savedMeanings }
}

// Update an existing vocabulary word and replace its additional meanings
export async function updateVocabulary(userId, wordId, formData) {
  const wordPayload = {
    japanese_word: formData.japanese_word.trim(),
    hiragana: formData.hiragana.trim(),
    primary_meaning: formData.primary_meaning.trim(),
    kanji: toNullable(formData.kanji),
    romaji: toNullable(formData.romaji),
    marathi_meaning: toNullable(formData.marathi_meaning),
    word_type: formData.word_type || 'noun',
    jlpt_level: toNullable(formData.jlpt_level),
    example_sentence: toNullable(formData.example_sentence),
    example_translation: toNullable(formData.example_translation),
    notes: toNullable(formData.notes),
    tags: formData.tags || [],
    status: formData.status || 'learning',
  }

  const { data: updatedWord, error: updateError } = await supabase
    .from('vocabulary')
    .update(wordPayload)
    .eq('id', wordId)
    .eq('user_id', userId)
    .select()
    .single()

  if (updateError) throw updateError

  // Replace child meanings cleanly
  const { error: deleteMeaningsError } = await supabase
    .from('vocabulary_meanings')
    .delete()
    .eq('vocabulary_id', wordId)
    .eq('user_id', userId)

  if (deleteMeaningsError) throw deleteMeaningsError

  const validExtraMeanings = (formData.additional_meanings || [])
    .map((item) => ({
      user_id: userId,
      vocabulary_id: wordId,
      meaning: item.meaning?.trim(),
      language: item.language || 'en',
      is_primary: false,
    }))
    .filter((item) => Boolean(item.meaning))

  let savedMeanings = []
  if (validExtraMeanings.length > 0) {
    const { data: meaningsData, error: meaningsError } = await supabase
      .from('vocabulary_meanings')
      .insert(validExtraMeanings)
      .select()

    if (meaningsError) throw meaningsError
    savedMeanings = meaningsData || []
  }

  return { ...updatedWord, vocabulary_meanings: savedMeanings }
}

// Quick status update (Learning / Learned / Difficult)
export async function updateVocabularyStatus(userId, wordId, status) {
  const { data, error } = await supabase
    .from('vocabulary')
    .update({ status })
    .eq('id', wordId)
    .eq('user_id', userId)
    .select()
    .single()

  if (error) throw error
  return data
}

// Delete a vocabulary word (child rows cascade automatically) + remove revision schedule
export async function deleteVocabulary(userId, wordId) {
  const { error } = await supabase
    .from('vocabulary')
    .delete()
    .eq('id', wordId)
    .eq('user_id', userId)

  if (error) throw error

  await supabase
    .from('learning_progress')
    .delete()
    .eq('user_id', userId)
    .eq('item_type', 'vocabulary')
    .eq('item_id', wordId)
}