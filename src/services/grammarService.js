import { supabase } from '../lib/supabase'

function toNullable(value) {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

// Keep only example pairs that have at least Japanese text or English text
function cleanExamples(list) {
  return (list || [])
    .map((item) => ({
      jp: item.jp?.trim() || '',
      en: item.en?.trim() || '',
    }))
    .filter((item) => item.jp || item.en)
}

const GRAMMAR_FULL_SELECT = `
  *,
  sentence_grammar (
    id,
    sentence_id,
    sentences (
      id,
      japanese_sentence,
      english_translation
    )
  )
`

export async function getGrammar(userId) {
  const { data, error } = await supabase
    .from('grammar')
    .select(GRAMMAR_FULL_SELECT)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data || []
}

export async function createGrammar(userId, formData) {
  const payload = {
    user_id: userId,
    pattern: formData.pattern.trim(),
    meaning: formData.meaning.trim(),
    explanation: toNullable(formData.explanation),
    structure: toNullable(formData.structure),
    positive_examples: cleanExamples(formData.positive_examples),
    negative_examples: cleanExamples(formData.negative_examples),
    past_examples: cleanExamples(formData.past_examples),
    related_grammar: toNullable(formData.related_grammar),
    jlpt_level: toNullable(formData.jlpt_level),
    notes: toNullable(formData.notes),
    status: formData.status || 'learning',
  }

  const { data: created, error } = await supabase
    .from('grammar')
    .insert(payload)
    .select(GRAMMAR_FULL_SELECT)
    .single()

  if (error) throw error

  // Enroll in spaced-repetition revision
  await supabase.from('learning_progress').insert({
    user_id: userId,
    item_type: 'grammar',
    item_id: created.id,
  })

  return created
}

export async function updateGrammar(userId, grammarId, formData) {
  const payload = {
    pattern: formData.pattern.trim(),
    meaning: formData.meaning.trim(),
    explanation: toNullable(formData.explanation),
    structure: toNullable(formData.structure),
    positive_examples: cleanExamples(formData.positive_examples),
    negative_examples: cleanExamples(formData.negative_examples),
    past_examples: cleanExamples(formData.past_examples),
    related_grammar: toNullable(formData.related_grammar),
    jlpt_level: toNullable(formData.jlpt_level),
    notes: toNullable(formData.notes),
    status: formData.status || 'learning',
  }

  const { data: updated, error } = await supabase
    .from('grammar')
    .update(payload)
    .eq('id', grammarId)
    .eq('user_id', userId)
    .select(GRAMMAR_FULL_SELECT)
    .single()

  if (error) throw error
  return updated
}

export async function updateGrammarStatus(userId, grammarId, status) {
  const { error } = await supabase
    .from('grammar')
    .update({ status })
    .eq('id', grammarId)
    .eq('user_id', userId)

  if (error) throw error
}

export async function deleteGrammar(userId, grammarId) {
  const { error } = await supabase
    .from('grammar')
    .delete()
    .eq('id', grammarId)
    .eq('user_id', userId)

  if (error) throw error

  await supabase
    .from('learning_progress')
    .delete()
    .eq('user_id', userId)
    .eq('item_type', 'grammar')
    .eq('item_id', grammarId)
}