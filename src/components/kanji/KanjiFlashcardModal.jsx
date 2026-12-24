import { useState } from 'react'
import { ChevronLeft, ChevronRight, Eye, RotateCcw } from 'lucide-react'
import { stopSpeaking } from '../../utils/speech'
import Modal from '../ui/Modal'
import Badge from '../ui/Badge'
import Button from '../ui/Button'
import SpeakButton from '../ui/SpeakButton'

function FlashcardDeck({ cards, onStatusChange, onStudied }) {
  const [index, setIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)

  const current = cards[index]
  if (!current) return null

  const onyomi = (current.kanji_readings || []).filter(
    (r) => r.reading_type === 'onyomi'
  )
  const kunyomi = (current.kanji_readings || []).filter(
    (r) => r.reading_type === 'kunyomi'
  )
  const hasReadings = onyomi.length > 0 || kunyomi.length > 0

  function handleReveal() {
    setRevealed(true)
    onStudied?.(current.id)
  }

  function goTo(nextIndex) {
    stopSpeaking()
    setIndex(nextIndex)
    setRevealed(false)
  }

  function handleMarkStatus(status) {
    onStatusChange(current.id, status)
    if (index < cards.length - 1) {
      goTo(index + 1)
    }
  }

  return (
    <div className="space-y-5">
      {/* Progress indicator */}
      <div className="flex items-center justify-between text-xs text-ink-muted">
        <span>
          Card {index + 1} of {cards.length}
        </span>
        <div className="flex items-center gap-1.5">
          {current.jlpt_level && (
            <Badge tone="accent">{current.jlpt_level}</Badge>
          )}
          <Badge tone="neutral">{current.status}</Badge>
        </div>
      </div>

      {/* Flashcard Face */}
      <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-line bg-paper p-8 text-center">
        <p className="font-jp text-7xl font-medium text-ink">
          {current.character}
        </p>

        {current.stroke_count && !revealed && (
          <p className="mt-3 text-xs text-ink-muted">
            Hint: {current.stroke_count} strokes
            {current.radical ? ` • Radical ${current.radical}` : ''}
          </p>
        )}

        {revealed ? (
          <div className="mt-6 w-full space-y-3 border-t border-line pt-5">
            <p className="text-lg font-semibold text-ink">
              {current.primary_meaning}
            </p>
            {current.kanji_meanings?.length > 0 && (
              <p className="text-xs text-ink-muted">
                {current.kanji_meanings.map((m) => m.meaning).join(' • ')}
              </p>
            )}

            {hasReadings ? (
              <div className="flex flex-wrap justify-center gap-3 pt-1 text-xs text-ink-muted">
                {onyomi.map((r) => (
                  <span key={r.id} className="inline-flex items-center gap-1.5">
                    <strong className="text-ink">On:</strong>
                    <span className="font-jp">{r.reading}</span>
                    <SpeakButton
                      text={r.hiragana || r.reading.replace(/\./g, '')}
                      size="sm"
                      label={`Pronounce ${r.reading}`}
                    />
                  </span>
                ))}
                {kunyomi.map((r) => (
                  <span key={r.id} className="inline-flex items-center gap-1.5">
                    <strong className="text-ink">Kun:</strong>
                    <span className="font-jp">{r.reading}</span>
                    <SpeakButton
                      text={r.hiragana || r.reading.replace(/\./g, '')}
                      size="sm"
                      label={`Pronounce ${r.reading}`}
                    />
                  </span>
                ))}
              </div>
            ) : (
              <div className="flex justify-center pt-1">
                <SpeakButton
                  text={current.character}
                  size="sm"
                  label={`Pronounce ${current.character}`}
                />
              </div>
            )}

            {current.notes && (
              <p className="pt-1 text-xs italic text-ink-muted">
                {current.notes}
              </p>
            )}
          </div>
        ) : (
          <div className="mt-6">
            <Button variant="primary" onClick={handleReveal}>
              <Eye className="h-4 w-4" />
              Reveal Answer
            </Button>
          </div>
        )}
      </div>

      {/* Quick Mastery Buttons when Answer is Revealed */}
      {revealed && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button
            variant="danger"
            size="sm"
            onClick={() => handleMarkStatus('difficult')}
          >
            Mark Difficult
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleMarkStatus('learning')}
          >
            Still Learning
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => handleMarkStatus('learned')}
          >
            Mark Learned
          </Button>
        </div>
      )}

      {/* Navigation Footer */}
      <div className="flex items-center justify-between border-t border-line pt-4">
        <Button
          variant="secondary"
          size="sm"
          disabled={index === 0}
          onClick={() => goTo(index - 1)}
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </Button>

        <button
          type="button"
          onClick={() => goTo(0)}
          className="inline-flex cursor-pointer items-center gap-1 text-xs text-ink-muted hover:text-ink"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Restart
        </button>

        <Button
          variant="secondary"
          size="sm"
          disabled={index === cards.length - 1}
          onClick={() => goTo(index + 1)}
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}

function KanjiFlashcardModal({
  isOpen,
  onClose,
  cards,
  onStatusChange,
  onStudied,
}) {
  function handleClose() {
    stopSpeaking()
    onClose()
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Kanji Flashcards"
      subtitle="Practice recalling meanings and Onyomi/Kunyomi readings."
    >
      {isOpen && (
        <FlashcardDeck
          key={cards.length}
          cards={cards}
          onStatusChange={onStatusChange}
          onStudied={onStudied}
        />
      )}
    </Modal>
  )
}

export default KanjiFlashcardModal