import { useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  Clock,
  Eye,
  History,
  Layers,
  Loader2,
  RotateCw,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { getRevisionData, submitReview } from '../services/revisionService'
import { calculateNextReview, formatInterval } from '../utils/spacedRepetition'
import PageHeader from '../components/ui/PageHeader'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import Badge from '../components/ui/Badge'
import EmptyState from '../components/ui/EmptyState'
import SpeakButton from '../components/ui/SpeakButton'

const MODULE_TABS = [
  { key: 'all', label: 'All Due' },
  { key: 'vocabulary', label: 'Vocabulary' },
  { key: 'kanji', label: 'Kanji' },
  { key: 'sentences', label: 'Sentences' },
  { key: 'grammar', label: 'Grammar' },
]

const RATING_BUTTONS = [
  {
    key: 'again',
    label: 'Again',
    style: 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100',
  },
  {
    key: 'hard',
    label: 'Hard',
    style: 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100',
  },
  {
    key: 'good',
    label: 'Good',
    style: 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100',
  },
  {
    key: 'easy',
    label: 'Easy',
    style: 'border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100',
  },
]

const RATING_TONE = {
  again: 'danger',
  hard: 'warning',
  good: 'success',
  easy: 'accent',
}

function getCardQuestionTitle(card) {
  const { item_type, data } = card
  if (item_type === 'vocabulary') return data.japanese_word
  if (item_type === 'kanji') return data.character
  if (item_type === 'sentence') return data.japanese_sentence
  if (item_type === 'grammar') return data.pattern
  return ''
}

function FlashcardQuestion({ card }) {
  const { item_type, data } = card

  return (
    <div className="text-center">
      <div className="mb-4 flex items-center justify-center gap-2">
        <Badge tone="neutral">{item_type}</Badge>
        {data.jlpt_level && <Badge tone="accent">{data.jlpt_level}</Badge>}
      </div>

      {item_type === 'kanji' ? (
        <p className="font-jp text-7xl font-medium text-ink">{data.character}</p>
      ) : item_type === 'sentence' ? (
        <p className="font-jp text-2xl font-medium leading-relaxed text-ink">
          {data.japanese_sentence}
        </p>
      ) : (
        <p className="font-jp text-4xl font-semibold text-ink">
          {item_type === 'vocabulary' ? data.japanese_word : data.pattern}
        </p>
      )}

      {item_type === 'vocabulary' && data.word_type && (
        <p className="mt-2 text-xs text-ink-muted">{data.word_type}</p>
      )}
      {item_type === 'kanji' && data.stroke_count && (
        <p className="mt-3 text-xs text-ink-muted">
          {data.stroke_count} strokes
          {data.radical ? ` • Radical ${data.radical}` : ''}
        </p>
      )}
    </div>
  )
}

function FlashcardAnswer({ card }) {
  const { item_type, data } = card

  if (item_type === 'vocabulary') {
    return (
      <div className="space-y-2 text-center">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <p className="font-jp text-lg text-ink-muted">
            {data.hiragana}
            {data.romaji ? ` (${data.romaji})` : ''}
          </p>
          <SpeakButton
            text={data.hiragana || data.japanese_word}
            showSlow
            size="sm"
          />
        </div>
        <p className="text-lg font-semibold text-ink">
          {data.primary_meaning}
          {data.vocabulary_meanings?.length > 0 && (
            <span className="font-normal text-ink-muted">
              {' '}
              • {data.vocabulary_meanings.map((m) => m.meaning).join(', ')}
            </span>
          )}
        </p>
        {data.marathi_meaning && (
          <p className="text-xs text-ink-muted">
            Marathi: {data.marathi_meaning}
          </p>
        )}
        {data.example_sentence && (
          <div className="mx-auto mt-3 flex max-w-lg items-start justify-between gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-left">
            <div>
              <p className="font-jp text-sm text-ink">
                {data.example_sentence}
              </p>
              {data.example_translation && (
                <p className="mt-0.5 text-xs text-ink-muted">
                  {data.example_translation}
                </p>
              )}
            </div>
            <SpeakButton text={data.example_sentence} size="sm" />
          </div>
        )}
      </div>
    )
  }

  if (item_type === 'kanji') {
    const onyomi = (data.kanji_readings || []).filter(
      (r) => r.reading_type === 'onyomi'
    )
    const kunyomi = (data.kanji_readings || []).filter(
      (r) => r.reading_type === 'kunyomi'
    )

    return (
      <div className="space-y-2 text-center">
        <p className="text-lg font-semibold text-ink">
          {data.primary_meaning}
        </p>
        {data.kanji_meanings?.length > 0 && (
          <p className="text-xs text-ink-muted">
            {data.kanji_meanings.map((m) => m.meaning).join(' • ')}
          </p>
        )}
        <div className="flex flex-wrap justify-center gap-3 pt-1 text-xs text-ink-muted">
          {onyomi.map((r) => (
            <span key={r.id} className="inline-flex items-center gap-1.5">
              <strong className="text-ink">On:</strong>
              <span className="font-jp">{r.reading}</span>
              <SpeakButton
                text={r.hiragana || r.reading.replace(/\./g, '')}
                size="sm"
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
              />
            </span>
          ))}
        </div>
        {data.notes && (
          <p className="pt-1 text-xs italic text-ink-muted">{data.notes}</p>
        )}
      </div>
    )
  }

  if (item_type === 'sentence') {
    return (
      <div className="space-y-2 text-center">
        <div className="flex justify-center">
          <SpeakButton text={data.japanese_sentence} showSlow size="sm" />
        </div>
        {data.hiragana && (
          <p className="font-jp text-sm text-ink-muted">{data.hiragana}</p>
        )}
        {data.romaji && (
          <p className="text-xs text-ink-muted">{data.romaji}</p>
        )}
        <p className="text-base font-semibold text-ink">
          {data.english_translation}
        </p>
        {data.marathi_translation && (
          <p className="text-xs text-ink-muted">
            Marathi: {data.marathi_translation}
          </p>
        )}
        {data.grammar_explanation && (
          <p className="mx-auto mt-2 max-w-lg rounded-xl border border-line bg-surface px-4 py-2 text-xs text-ink-muted">
            {data.grammar_explanation}
          </p>
        )}
      </div>
    )
  }

  // Grammar answer
  const firstPositive = data.positive_examples?.[0]
  return (
    <div className="space-y-2 text-center">
      <p className="text-lg font-semibold text-ink">{data.meaning}</p>
      {data.structure && (
        <p className="inline-block rounded-lg border border-line bg-surface px-3 py-1 font-jp text-xs text-ink">
          {data.structure}
        </p>
      )}
      {data.explanation && (
        <p className="mx-auto max-w-lg text-xs text-ink-muted">
          {data.explanation}
        </p>
      )}
      {firstPositive?.jp && (
        <div className="mx-auto mt-2 flex max-w-lg items-start justify-between gap-2 rounded-xl border border-line bg-surface px-4 py-2 text-left">
          <div>
            <p className="font-jp text-sm text-ink">{firstPositive.jp}</p>
            {firstPositive.en && (
              <p className="text-xs text-ink-muted">{firstPositive.en}</p>
            )}
          </div>
          <SpeakButton text={firstPositive.jp} size="sm" />
        </div>
      )}
    </div>
  )
}

function RevisionPage() {
  const { user } = useAuth()

  const [decks, setDecks] = useState({
    vocabulary: [],
    kanji: [],
    sentences: [],
    grammar: [],
  })
  const [history, setHistory] = useState([])
  const [activeTab, setActiveTab] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Active flashcard session state
  const [sessionQueue, setSessionQueue] = useState([])
  const [inSession, setInSession] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [completedCount, setCompletedCount] = useState(0)

  async function refreshData() {
    const data = await getRevisionData(user.id)
    setDecks(data.decks)
    setHistory(data.history)
  }

  useEffect(() => {
    async function loadRevision() {
      try {
        setLoading(true)
        setError('')
        const data = await getRevisionData(user.id)
        setDecks(data.decks)
        setHistory(data.history)
      } catch (err) {
        setError(err.message || 'Failed to load revision queue.')
      } finally {
        setLoading(false)
      }
    }

    loadRevision()
  }, [user.id])

  // Cards for the selected module tab
  const currentTabCards = useMemo(() => {
    if (activeTab === 'all') {
      return [
        ...decks.vocabulary,
        ...decks.kanji,
        ...decks.sentences,
        ...decks.grammar,
      ]
    }
    return decks[activeTab] || []
  }, [decks, activeTab])

  const dueCards = useMemo(
    () => currentTabCards.filter((card) => card.isDue),
    [currentTabCards]
  )

  const dueCounts = useMemo(
    () => ({
      vocabulary: decks.vocabulary.filter((c) => c.isDue).length,
      kanji: decks.kanji.filter((c) => c.isDue).length,
      sentences: decks.sentences.filter((c) => c.isDue).length,
      grammar: decks.grammar.filter((c) => c.isDue).length,
      all:
        decks.vocabulary.filter((c) => c.isDue).length +
        decks.kanji.filter((c) => c.isDue).length +
        decks.sentences.filter((c) => c.isDue).length +
        decks.grammar.filter((c) => c.isDue).length,
    }),
    [decks]
  )

  function startSession(cardsToStudy) {
    if (cardsToStudy.length === 0) return
    setSessionQueue(cardsToStudy)
    setCompletedCount(0)
    setRevealed(false)
    setInSession(true)
  }

  function exitSession() {
    setInSession(false)
    setSessionQueue([])
    setRevealed(false)
  }

  async function handleRate(rating) {
    const currentCard = sessionQueue[0]
    if (!currentCard || submitting) return

    setSubmitting(true)
    setError('')

    try {
      const updatedProgress = await submitReview(user.id, currentCard, rating)

      const remaining = sessionQueue.slice(1)
      if (rating === 'again') {
        // Put "Again" cards back at the end of the session for immediate reinforcement
        const reQueued = {
          ...currentCard,
          progress: { ...currentCard.progress, ...updatedProgress },
        }
        setSessionQueue([...remaining, reQueued])
      } else {
        setSessionQueue(remaining)
        setCompletedCount((prev) => prev + 1)
      }

      setRevealed(false)

      // Refresh background counts & history when queue finishes
      if (remaining.length === 0 && rating !== 'again') {
        await refreshData()
      }
    } catch (err) {
      setError(err.message || 'Could not save revision rating.')
    } finally {
      setSubmitting(false)
    }
  }

  const currentCard = sessionQueue[0] || null

  return (
    <div className="space-y-6">
      <PageHeader
        japaneseTitle="復習"
        title="Revision & Flashcards"
        description="Practice daily spaced-repetition cards across Vocabulary, Kanji, Sentences, and Grammar."
        action={
          inSession && (
            <Button variant="secondary" onClick={exitSession}>
              Exit Session
            </Button>
          )
        }
      />

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16 text-sm text-ink-muted">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-accent" />
          Preparing your revision decks...
        </div>
      ) : inSession ? (
        /* ================= ACTIVE FLASHCARD SESSION ================= */
        currentCard ? (
          <Card className="mx-auto max-w-2xl p-6 sm:p-8">
            <div className="mb-6 flex items-center justify-between text-xs text-ink-muted">
              <span>Remaining in session: {sessionQueue.length}</span>
              <span>Completed: {completedCount}</span>
            </div>

            <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-line bg-paper px-6 py-10">
              <FlashcardQuestion card={currentCard} />

              {revealed ? (
                <div className="mt-6 w-full border-t border-line pt-6">
                  <FlashcardAnswer card={currentCard} />
                </div>
              ) : (
                <div className="mt-8">
                  <Button variant="primary" onClick={() => setRevealed(true)}>
                    <Eye className="h-4 w-4" />
                    Reveal Answer
                  </Button>
                </div>
              )}
            </div>

            {revealed && (
              <div className="mt-6">
                <p className="mb-2.5 text-center text-xs text-ink-muted">
                  How well did you recall this?
                </p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {RATING_BUTTONS.map((btn) => {
                    const preview = calculateNextReview(
                      currentCard.progress,
                      btn.key
                    )
                    return (
                      <button
                        key={btn.key}
                        type="button"
                        disabled={submitting}
                        onClick={() => handleRate(btn.key)}
                        className={`flex cursor-pointer flex-col items-center rounded-xl border px-3 py-2.5 transition-colors disabled:opacity-50 ${btn.style}`}
                      >
                        <span className="text-sm font-semibold">
                          {btn.label}
                        </span>
                        <span className="mt-0.5 text-[11px] opacity-80">
                          {formatInterval(preview.interval_days)}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </Card>
        ) : (
          /* Session Complete Card */
          <Card className="mx-auto max-w-xl py-12 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-semibold text-ink">
              Session Complete! お疲れ様でした
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              You reviewed {completedCount}{' '}
              {completedCount === 1 ? 'card' : 'cards'}. Your next review dates
              and daily streak have been updated.
            </p>
            <div className="mt-6">
              <Button variant="primary" onClick={exitSession}>
                Back to Revision Overview
              </Button>
            </div>
          </Card>
        )
      ) : (
        /* ================= REVISION OVERVIEW ================= */
        <>
          {/* Module Tabs */}
          <div className="flex flex-wrap gap-2">
            {MODULE_TABS.map((tab) => {
              const isActive = activeTab === tab.key
              const dueCount = dueCounts[tab.key] || 0

              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'border-accent bg-accent-soft text-accent'
                      : 'border-line bg-surface text-ink-muted hover:text-ink'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[11px] ${
                      isActive
                        ? 'bg-accent text-white'
                        : 'bg-paper text-ink-muted'
                    }`}
                  >
                    {dueCount}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Start Study Banner */}
          {currentTabCards.length === 0 ? (
            <EmptyState
              icon={<Layers className="h-5 w-5" />}
              title="No cards in this deck yet"
              description="Add entries in Vocabulary, Kanji, Sentences, or Grammar and they will automatically appear here for spaced repetition."
            />
          ) : (
            <Card className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                  Daily Revision Queue
                </p>
                <h2 className="mt-1 text-xl font-semibold text-ink">
                  {dueCards.length === 0
                    ? 'All caught up for today!'
                    : `${dueCards.length} ${
                        dueCards.length === 1 ? 'card' : 'cards'
                      } ready for revision`}
                </h2>
                <p className="mt-1 text-xs text-ink-muted">
                  Total items in this deck: {currentTabCards.length}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {dueCards.length > 0 && (
                  <Button
                    variant="primary"
                    onClick={() => startSession(dueCards)}
                  >
                    <RotateCw className="h-4 w-4" />
                    Study Due ({dueCards.length})
                  </Button>
                )}
                <Button
                  variant="secondary"
                  onClick={() => startSession(currentTabCards)}
                >
                  Practice All ({currentTabCards.length})
                </Button>
              </div>
            </Card>
          )}

          {/* Daily Revision List & Revision History */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Daily Revision List */}
            <Card>
              <div className="mb-4 flex items-center gap-2">
                <Clock className="h-4 w-4 text-accent" />
                <h3 className="text-sm font-semibold text-ink">
                  Daily Revision List ({dueCards.length} due)
                </h3>
              </div>

              {dueCards.length === 0 ? (
                <p className="rounded-xl border border-dashed border-line bg-paper/60 px-4 py-8 text-center text-xs text-ink-muted">
                  Nothing due right now. Come back tomorrow or click Practice
                  All for extra review!
                </p>
              ) : (
                <ul className="divide-y divide-line">
                  {dueCards.slice(0, 10).map((card) => (
                    <li
                      key={`${card.item_type}:${card.id}`}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <span className="truncate font-jp text-sm font-medium text-ink">
                        {getCardQuestionTitle(card)}
                      </span>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Badge tone="neutral">{card.item_type}</Badge>
                        <Badge tone="accent">
                          {card.progress.repetitions === 0 ? 'New' : 'Due'}
                        </Badge>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            {/* Recent Revision History */}
            <Card>
              <div className="mb-4 flex items-center gap-2">
                <History className="h-4 w-4 text-ink-muted" />
                <h3 className="text-sm font-semibold text-ink">
                  Recent Revision History
                </h3>
              </div>

              {history.length === 0 ? (
                <p className="rounded-xl border border-dashed border-line bg-paper/60 px-4 py-8 text-center text-xs text-ink-muted">
                  Your completed flashcard reviews will be logged here.
                </p>
              ) : (
                <ul className="divide-y divide-line">
                  {history.slice(0, 10).map((entry) => (
                    <li
                      key={entry.id}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-jp text-xs font-medium text-ink">
                          {entry.label}
                        </p>
                        <p className="text-[11px] text-ink-muted">
                          {new Date(entry.reviewed_at).toLocaleString()} • Next
                          in {formatInterval(entry.new_interval)}
                        </p>
                      </div>
                      <Badge tone={RATING_TONE[entry.rating] || 'neutral'}>
                        {entry.rating}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  )
}

export default RevisionPage