import { getVocabulary } from './vocabularyService'
import { getKanji } from './kanjiService'
import { getSentences } from './sentenceService'
import { getGrammar } from './grammarService'

// Standardizes Japanese full-width/half-width Unicode characters & casing
export function normalizeSearchText(text) {
  if (!text) return ''
  return String(text).normalize('NFKC').toLowerCase()
}

function matchesQuery(fields, normalizedQuery) {
  return fields.some((field) =>
    normalizeSearchText(field).includes(normalizedQuery)
  )
}

// Fetch all 4 notebook modules in parallel for instant multi-module search
export async function loadSearchIndex(userId) {
  const [vocabulary, kanji, sentences, grammar] = await Promise.all([
    getVocabulary(userId),
    getKanji(userId),
    getSentences(userId),
    getGrammar(userId),
  ])

  return { vocabulary, kanji, sentences, grammar }
}

// Filter across Vocabulary, Kanji, Sentences, and Grammar
export function filterSearchIndex(index, rawQuery) {
  const q = normalizeSearchText(rawQuery).trim()
  if (!q) {
    return { vocabulary: [], kanji: [], sentences: [], grammar: [] }
  }

  const vocabulary = (index.vocabulary || []).filter((item) =>
    matchesQuery(
      [
        item.japanese_word,
        item.hiragana,
        item.kanji,
        item.romaji,
        item.primary_meaning,
        item.marathi_meaning,
        item.example_sentence,
        item.notes,
        item.jlpt_level,
        ...(item.vocabulary_meanings || []).map((m) => m.meaning),
        ...(item.tags || []),
      ],
      q
    )
  )

  const kanji = (index.kanji || []).filter((item) =>
    matchesQuery(
      [
        item.character,
        item.primary_meaning,
        item.radical,
        item.jlpt_level,
        item.notes,
        ...(item.kanji_meanings || []).map((m) => m.meaning),
        ...(item.kanji_readings || []).flatMap((r) => [
          r.reading,
          r.hiragana,
          r.romaji,
        ]),
      ],
      q
    )
  )

  const sentences = (index.sentences || []).filter((item) =>
    matchesQuery(
      [
        item.japanese_sentence,
        item.hiragana,
        item.romaji,
        item.english_translation,
        item.marathi_translation,
        item.grammar_explanation,
        item.notes,
        item.jlpt_level,
      ],
      q
    )
  )

  const grammar = (index.grammar || []).filter((item) =>
    matchesQuery(
      [
        item.pattern,
        item.meaning,
        item.structure,
        item.explanation,
        item.related_grammar,
        item.notes,
        item.jlpt_level,
        ...(item.positive_examples || []).flatMap((ex) => [ex.jp, ex.en]),
        ...(item.negative_examples || []).flatMap((ex) => [ex.jp, ex.en]),
        ...(item.past_examples || []).flatMap((ex) => [ex.jp, ex.en]),
      ],
      q
    )
  )

  return { vocabulary, kanji, sentences, grammar }
}