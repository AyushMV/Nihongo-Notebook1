import { Pencil, Trash2 } from 'lucide-react'
import Card from '../ui/Card'
import Badge from '../ui/Badge'
import SpeakButton from '../ui/SpeakButton'

const STATUS_SELECT_STYLES = {
  learning: 'border-amber-200 bg-amber-50 text-amber-800',
  learned: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  difficult: 'border-rose-200 bg-rose-50 text-rose-800',
}

const WORD_TYPE_LABELS = {
  noun: 'Noun',
  verb: 'Verb',
  'i-adjective': 'i-Adjective',
  'na-adjective': 'na-Adjective',
  adverb: 'Adverb',
  particle: 'Particle',
  expression: 'Expression',
  other: 'Other',
}

function VocabularyCard({ word, onEdit, onDelete, onStatusChange }) {
  const extraEnglish = (word.vocabulary_meanings || []).filter(
    (m) => m.language !== 'mr'
  )
  const extraMarathi = (word.vocabulary_meanings || []).filter(
    (m) => m.language === 'mr'
  )

  return (
    <Card className="p-5">
      {/* Top Row: Word + Pronunciation + Badges + Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-jp text-xl font-semibold text-ink">
              {word.japanese_word}
            </h2>
            <span className="font-jp text-sm text-ink-muted">
              {word.hiragana}
            </span>
            {word.romaji && (
              <span className="text-xs text-ink-muted">({word.romaji})</span>
            )}
            <SpeakButton
              text={word.hiragana || word.japanese_word}
              showSlow
              label={`Pronounce ${word.japanese_word}`}
            />
          </div>

          {/* English Meanings */}
          <p className="mt-1.5 text-sm font-medium text-ink">
            {word.primary_meaning}
            {extraEnglish.length > 0 && (
              <span className="font-normal text-ink-muted">
                {' '}
                • {extraEnglish.map((m) => m.meaning).join(' • ')}
              </span>
            )}
          </p>

          {/* Marathi Meanings (if provided) */}
          {(word.marathi_meaning || extraMarathi.length > 0) && (
            <p className="mt-0.5 text-xs text-ink-muted">
              <span className="font-medium text-ink/80">Marathi:</span>{' '}
              {[
                word.marathi_meaning,
                ...extraMarathi.map((m) => m.meaning),
              ]
                .filter(Boolean)
                .join(' • ')}
            </p>
          )}
        </div>

        {/* Right Controls: Badges, Quick Status Dropdown, Edit & Delete */}
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          {word.jlpt_level && <Badge tone="accent">{word.jlpt_level}</Badge>}
          <Badge tone="neutral">
            {WORD_TYPE_LABELS[word.word_type] || word.word_type}
          </Badge>

          <select
            value={word.status}
            onChange={(e) => onStatusChange(word.id, e.target.value)}
            aria-label="Change learning status"
            className={`cursor-pointer rounded-md border px-2 py-0.5 text-xs font-medium outline-none ${
              STATUS_SELECT_STYLES[word.status] || STATUS_SELECT_STYLES.learning
            }`}
          >
            <option value="learning">Learning</option>
            <option value="learned">Learned</option>
            <option value="difficult">Difficult</option>
          </select>

          <button
            type="button"
            onClick={() => onEdit(word)}
            title="Edit word"
            className="cursor-pointer rounded-lg p-1.5 text-ink-muted hover:bg-paper hover:text-ink"
          >
            <Pencil className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onDelete(word)}
            title="Delete word"
            className="cursor-pointer rounded-lg p-1.5 text-ink-muted hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Optional Example Sentence with Audio */}
      {word.example_sentence && (
        <div className="mt-3.5 flex items-start justify-between gap-3 rounded-xl border border-line bg-paper px-3.5 py-2.5">
          <div className="min-w-0">
            <p className="font-jp text-sm text-ink">{word.example_sentence}</p>
            {word.example_translation && (
              <p className="mt-0.5 text-xs text-ink-muted">
                {word.example_translation}
              </p>
            )}
          </div>
          <SpeakButton
            text={word.example_sentence}
            size="sm"
            label="Pronounce example sentence"
          />
        </div>
      )}

      {/* Optional Kanji, Notes & Tags Footer */}
      {(word.kanji || word.notes || word.tags?.length > 0) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs text-ink-muted">
          <div className="space-y-1">
            {word.kanji && (
              <p>
                <span className="font-medium text-ink/80">Kanji:</span>{' '}
                <span className="font-jp text-ink">{word.kanji}</span>
              </p>
            )}
            {word.notes && <p>{word.notes}</p>}
          </div>

          {word.tags?.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {word.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md border border-line bg-paper px-2 py-0.5 text-[11px] text-ink-muted"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </Card>
  )
}

export default VocabularyCard