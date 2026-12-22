import { supabase } from '../lib/supabase'
import { getVocabulary } from './vocabularyService'
import { getKanji } from './kanjiService'
import { getSentences } from './sentenceService'
import { getGrammar } from './grammarService'

function getTodayFilenameStamp() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

// Helper that triggers a safe local file download in the browser
function triggerFileDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

function escapeCsvCell(value) {
  const str = String(value ?? '')
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

// Load profile preferences
export async function getProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('display_name, daily_goal, current_streak, longest_streak')
    .eq('id', userId)
    .single()

  if (error) throw error
  return data
}

// Save updated Display Name and Daily Revision Goal
export async function updateProfile(userId, { display_name, daily_goal }) {
  const goalNumber = Math.max(1, Math.min(500, Number(daily_goal) || 20))

  const { data, error } = await supabase
    .from('profiles')
    .update({
      display_name: display_name?.trim() || null,
      daily_goal: goalNumber,
    })
    .eq('id', userId)
    .select()
    .single()

  if (error) throw error
  return data
}

// Export the user's entire Nihongo Notebook (all tables) as a JSON backup file
export async function exportFullBackupJson(userId) {
  const [
    profile,
    vocabulary,
    kanji,
    sentences,
    grammar,
    progressRes,
    historyRes,
  ] = await Promise.all([
    getProfile(userId),
    getVocabulary(userId),
    getKanji(userId),
    getSentences(userId),
    getGrammar(userId),
    supabase.from('learning_progress').select('*').eq('user_id', userId),
    supabase
      .from('revision_history')
      .select('*')
      .eq('user_id', userId)
      .order('reviewed_at', { ascending: false }),
  ])

  if (progressRes.error) throw progressRes.error
  if (historyRes.error) throw historyRes.error

  const backupPayload = {
    app: 'Nihongo Notebook',
    version: '1.0',
    exported_at: new Date().toISOString(),
    profile,
    counts: {
      vocabulary: vocabulary.length,
      kanji: kanji.length,
      sentences: sentences.length,
      grammar: grammar.length,
      revisions: (historyRes.data || []).length,
    },
    data: {
      vocabulary,
      kanji,
      sentences,
      grammar,
      learning_progress: progressRes.data || [],
      revision_history: historyRes.data || [],
    },
  }

  const filename = `nihongo-notebook-backup-${getTodayFilenameStamp()}.json`
  triggerFileDownload(
    JSON.stringify(backupPayload, null, 2),
    filename,
    'application/json;charset=utf-8'
  )

  return backupPayload.counts
}

// Export Vocabulary as a UTF-8 CSV spreadsheet (Excel & Google Sheets friendly)
export async function exportVocabularyCsv(userId) {
  const vocabulary = await getVocabulary(userId)

  const headers = [
    'Japanese Word',
    'Hiragana',
    'Kanji',
    'Romaji',
    'English Meaning',
    'Additional Meanings',
    'Marathi Meaning',
    'Word Type',
    'JLPT Level',
    'Status',
    'Example Sentence',
    'Example Translation',
    'Tags',
    'Notes',
  ]

  const rows = vocabulary.map((word) => [
    word.japanese_word,
    word.hiragana,
    word.kanji || '',
    word.romaji || '',
    word.primary_meaning,
    (word.vocabulary_meanings || []).map((m) => m.meaning).join('; '),
    word.marathi_meaning || '',
    word.word_type,
    word.jlpt_level || '',
    word.status,
    word.example_sentence || '',
    word.example_translation || '',
    (word.tags || []).join(', '),
    word.notes || '',
  ])

  const csvBody = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ].join('\r\n')

  // Prepend UTF-8 BOM so Excel displays Japanese and Marathi characters properly
  const filename = `nihongo-notebook-vocabulary-${getTodayFilenameStamp()}.csv`
  triggerFileDownload('\uFEFF' + csvBody, filename, 'text/csv;charset=utf-8')

  return vocabulary.length
}