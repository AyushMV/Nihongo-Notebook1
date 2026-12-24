import { useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { getStrokeOrderUrl } from '../../utils/kanjiStrokeOrder'
import Modal from '../ui/Modal'
import Badge from '../ui/Badge'
import Button from '../ui/Button'
import SpeakButton from '../ui/SpeakButton'

const STATUS_SELECT_STYLES = {
  learning: 'border-amber-200 bg-amber-50 text-amber-800',
  learned: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  difficult: 'border-rose-200 bg-rose-50 text-rose-800',
}

function KanjiDetailContent({ kanji, onEdit, onDelete, onStatusChange }) {
  const [diagramFailed, setDiagramFailed] = useState(false)

  const strokeUrl = getStrokeOrderUrl(kanji.character, kanji.stroke_order_url)
  const onyomi = (kanji.kanji_readings || []).filter(
    (r) => r.reading_type === 'onyomi'
  )
  const kunyomi = (kanji.kanji_readings || []).filter(
    (r) => r.reading_type === 'kunyomi'
  )
  const linkedWords = (kanji.vocabulary_kanji || [])
    .map((link) => link.vocabulary)
    .filter(Boolean)

  return (
    <div className="space-y-5">
      {/* Top Character + Stroke Order Diagram */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col items-center justify-center rounded-2xl border border-line bg-paper p-6 text-center">
          <p className="font-jp text-7xl font-medium text-ink">
            {kanji.character}
          </p>
          <p className="mt-3 text-base font-semibold text-ink">
            {kanji.primary_meaning}
          </p>
          {kanji.kanji_meanings?.length > 0 && (
            <p className="mt-0.5 text-xs text-ink-muted">
              {kanji.kanji_meanings.map((m) => m.meaning).join(' • ')}
            </p>
          )}
        </div>

        <div className="flex flex-col items-center justify-center rounded-2xl border border-line bg-paper p-5 text-center">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Stroke Order Diagram
          </p>

          {strokeUrl && !diagramFailed ? (
            <div className="flex h-32 w-32 items-center justify-center rounded-xl border border-line bg-surface p-2">
              <img
                src={strokeUrl}
                alt={`Stroke order for ${kanji.character}`}
                onError={() => setDiagramFailed(true)}
                className="h-full w-full object-contain"
              />
            </div>
          ) : (
            <div className="flex h-32 w-full items-center justify-center rounded-xl border border-dashed border-line bg-surface px-4 text-xs text-ink-muted">
              Stroke order diagram unavailable for this character.
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-ink-muted">
            {kanji.stroke_count && <span>{kanji.stroke_count} strokes</span>}
            {kanji.radical && (
              <span>
                • Radical <strong className="font-jp text-ink">{kanji.radical}</strong>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Metadata & Status Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-paper/60 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          {kanji.jlpt_level && <Badge tone="accent">JLPT {kanji.jlpt_level}</Badge>}
          <span className="text-xs text-ink-muted">Learning Status:</span>
          <select
            value={kanji.status}
            onChange={(e) => onStatusChange(kanji.id, e.target.value)}
            className={`cursor-pointer rounded-md border px-2 py-0.5 text-xs font-medium outline-none ${
              STATUS_SELECT_STYLES[kanji.status] || STATUS_SELECT_STYLES.learning
            }`}
          >
            <option value="learning">Learning</option>
            <option value="learned">Learned</option>
            <option value="difficult">Difficult</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => onEdit(kanji)}>
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Button>
          <Button variant="danger" size="sm" onClick={() => onDelete(kanji)}>
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </Button>
        </div>
      </div>

{/* Readings Breakdown */}
<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
  <div className="rounded-xl border border-line bg-surface p-4">
    <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
      Onyomi (音読み)
    </p>
    {onyomi.length === 0 ? (
      <p className="mt-2 text-xs text-ink-muted">None saved</p>
    ) : (
      <ul className="mt-2 space-y-2">
        {onyomi.map((r) => (
          <li
            key={r.id}
            className="flex items-center justify-between gap-2 text-sm text-ink"
          >
            <div>
              <span className="font-jp font-medium">{r.reading}</span>
              {(r.hiragana || r.romaji) && (
                <span className="ml-2 text-xs text-ink-muted">
                  {[r.hiragana, r.romaji].filter(Boolean).join(' • ')}
                </span>
              )}
            </div>
            <SpeakButton
              text={r.hiragana || r.reading.replace(/\./g, '')}
              size="sm"
              label={`Pronounce ${r.reading}`}
            />
          </li>
        ))}
      </ul>
    )}
  </div>

  <div className="rounded-xl border border-line bg-surface p-4">
    <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
      Kunyomi (訓読み)
    </p>
    {kunyomi.length === 0 ? (
      <p className="mt-2 text-xs text-ink-muted">None saved</p>
    ) : (
      <ul className="mt-2 space-y-2">
        {kunyomi.map((r) => (
          <li
            key={r.id}
            className="flex items-center justify-between gap-2 text-sm text-ink"
          >
            <div>
              <span className="font-jp font-medium">{r.reading}</span>
              {(r.hiragana || r.romaji) && (
                <span className="ml-2 text-xs text-ink-muted">
                  {[r.hiragana, r.romaji].filter(Boolean).join(' • ')}
                </span>
              )}
            </div>
            <SpeakButton
              text={r.hiragana || r.reading.replace(/\./g, '')}
              size="sm"
              label={`Pronounce ${r.reading}`}
            />
          </li>
        ))}
      </ul>
    )}
  </div>
</div>

{/* Connected Vocabulary */}
<div>
  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
    Connected Vocabulary ({linkedWords.length})
  </h3>
  {linkedWords.length === 0 ? (
    <p className="text-xs text-ink-muted">
      No vocabulary words linked yet. Click Edit to connect saved words.
    </p>
  ) : (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {linkedWords.map((word) => (
        <div
          key={word.id}
          className="flex items-center justify-between gap-2 rounded-xl border border-line bg-paper px-3.5 py-2.5"
        >
          <div className="min-w-0">
            <p className="truncate font-jp text-sm font-medium text-ink">
              {word.japanese_word}{' '}
              <span className="font-normal text-ink-muted">
                ({word.hiragana})
              </span>
            </p>
            <p className="truncate text-xs text-ink-muted">
              {word.primary_meaning}
            </p>
          </div>
          <SpeakButton
            text={word.hiragana || word.japanese_word}
            size="sm"
            label={`Pronounce ${word.japanese_word}`}
          />
        </div>
      ))}
    </div>
  )}
</div>

      {/* Example Sentences & Notes */}
      {kanji.example_sentences && (
        <div className="rounded-xl border border-line bg-paper px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Example Sentences
          </p>
          <p className="mt-1.5 whitespace-pre-line font-jp text-sm text-ink">
            {kanji.example_sentences}
          </p>
        </div>
      )}

      {kanji.notes && (
        <div className="rounded-xl border border-line bg-surface px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Personal Notes
          </p>
          <p className="mt-1.5 whitespace-pre-line text-sm text-ink-muted">
            {kanji.notes}
          </p>
        </div>
      )}
    </div>
  )
}

function KanjiDetailModal({ kanji, onClose, onEdit, onDelete, onStatusChange }) {
  return (
    <Modal
      isOpen={Boolean(kanji)}
      onClose={onClose}
      title={kanji ? `Kanji Detail — ${kanji.character}` : 'Kanji Detail'}
      subtitle="Inspect stroke order, readings, linked vocabulary, and study notes."
    >
      {kanji && (
        <KanjiDetailContent
          key={kanji.id}
          kanji={kanji}
          onEdit={onEdit}
          onDelete={onDelete}
          onStatusChange={onStatusChange}
        />
      )}
    </Modal>
  )
}

export default KanjiDetailModal