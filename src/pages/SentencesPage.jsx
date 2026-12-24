import { useEffect, useMemo, useState } from 'react'
import {
  Loader2,
  MessageSquareQuote,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import {
  createSentence,
  deleteSentence,
  getGrammarOptions,
  getSentences,
  updateSentence,
  updateSentenceStatus,
} from '../services/sentenceService'
import { getVocabulary } from '../services/vocabularyService'
import PageHeader from '../components/ui/PageHeader'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import EmptyState from '../components/ui/EmptyState'
import SentenceFormModal from '../components/sentences/SentenceFormModal'
import SpeakButton from '../components/ui/SpeakButton'

const STATUS_SELECT_STYLES = {
  learning: 'border-amber-200 bg-amber-50 text-amber-800',
  learned: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  difficult: 'border-rose-200 bg-rose-50 text-rose-800',
}

const DIFFICULTY_LABELS = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
}

const SELECT_CLASS =
  'rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent'

function SentencesPage() {
  const { user } = useAuth()

  const [sentences, setSentences] = useState([])
  const [vocabularyList, setVocabularyList] = useState([])
  const [grammarList, setGrammarList] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Search & filters
  const [searchQuery, setSearchQuery] = useState('')
  const [jlptFilter, setJlptFilter] = useState('')
  const [difficultyFilter, setDifficultyFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingSentence, setEditingSentence] = useState(null)

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true)
        setError('')
        const [sentencesData, vocabData, grammarData] = await Promise.all([
          getSentences(user.id),
          getVocabulary(user.id),
          getGrammarOptions(user.id),
        ])
        setSentences(sentencesData)
        setVocabularyList(vocabData)
        setGrammarList(grammarData)
      } catch (err) {
        setError(err.message || 'Failed to load sentences.')
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [user.id])

  const filteredSentences = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()

    return sentences.filter((item) => {
      if (jlptFilter && item.jlpt_level !== jlptFilter) return false
      if (difficultyFilter && item.difficulty_level !== difficultyFilter) {
        return false
      }
      if (statusFilter && item.status !== statusFilter) return false
      if (!q) return true

      const searchable = [
        item.japanese_sentence,
        item.hiragana,
        item.romaji,
        item.english_translation,
        item.marathi_translation,
        item.grammar_explanation,
        item.notes,
        ...(item.sentence_vocabulary || []).map(
          (link) => link.vocabulary?.japanese_word
        ),
        ...(item.sentence_grammar || []).map((link) => link.grammar?.pattern),
      ]

      return searchable.some((val) => val && val.toLowerCase().includes(q))
    })
  }, [sentences, searchQuery, jlptFilter, difficultyFilter, statusFilter])

  const hasActiveFilters = Boolean(
    searchQuery || jlptFilter || difficultyFilter || statusFilter
  )

  function clearFilters() {
    setSearchQuery('')
    setJlptFilter('')
    setDifficultyFilter('')
    setStatusFilter('')
  }

  function openAddModal() {
    setEditingSentence(null)
    setIsModalOpen(true)
  }

  function openEditModal(item) {
    setEditingSentence(item)
    setIsModalOpen(true)
  }

  async function handleSaveSentence(formData) {
    if (editingSentence) {
      const updated = await updateSentence(
        user.id,
        editingSentence.id,
        formData
      )
      setSentences((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      )
    } else {
      const created = await createSentence(user.id, formData)
      setSentences((prev) => [created, ...prev])
    }
  }

  async function handleStatusChange(sentenceId, newStatus) {
    setError('')
    try {
      await updateSentenceStatus(user.id, sentenceId, newStatus)
      setSentences((prev) =>
        prev.map((item) =>
          item.id === sentenceId ? { ...item, status: newStatus } : item
        )
      )
    } catch (err) {
      setError(err.message || 'Could not update sentence status.')
    }
  }

  async function handleDeleteSentence(item) {
    const confirmed = window.confirm(
      `Delete this sentence?\n"${item.japanese_sentence}"`
    )
    if (!confirmed) return

    setError('')
    try {
      await deleteSentence(user.id, item.id)
      setSentences((prev) => prev.filter((s) => s.id !== item.id))
    } catch (err) {
      setError(err.message || 'Could not delete sentence.')
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        japaneseTitle="例文"
        title="Sentences"
        description="Save real Japanese sentences with translations, grammar notes, and linked vocabulary."
        action={
          <Button variant="primary" onClick={openAddModal}>
            <Plus className="h-4 w-4" />
            Add Sentence
          </Button>
        }
      />

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-xs">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search sentences in Japanese, Hiragana, Romaji, English, or Marathi..."
            className="w-full rounded-lg border border-line bg-paper py-2 pl-9 pr-9 text-sm text-ink outline-none focus:border-accent focus:bg-surface"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded p-0.5 text-ink-muted hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={jlptFilter}
            onChange={(e) => setJlptFilter(e.target.value)}
            className={SELECT_CLASS}
          >
            <option value="">All JLPT Levels</option>
            <option value="N5">JLPT N5</option>
            <option value="N4">JLPT N4</option>
            <option value="N3">JLPT N3</option>
            <option value="N2">JLPT N2</option>
            <option value="N1">JLPT N1</option>
          </select>

          <select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
            className={SELECT_CLASS}
          >
            <option value="">All Difficulties</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={SELECT_CLASS}
          >
            <option value="">All Statuses</option>
            <option value="learning">Learning</option>
            <option value="learned">Learned</option>
            <option value="difficult">Difficult</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="cursor-pointer px-2 py-1 text-xs font-medium text-accent hover:underline"
            >
              Clear filters
            </button>
          )}

          {!loading && (
            <span className="ml-auto text-xs text-ink-muted">
              Showing {filteredSentences.length} of {sentences.length}{' '}
              {sentences.length === 1 ? 'sentence' : 'sentences'}
            </span>
          )}
        </div>
      </div>

      {/* Sentence Cards */}
      {loading ? (
        <div className="flex items-center justify-center py-16 text-sm text-ink-muted">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-accent" />
          Loading your sentences...
        </div>
      ) : sentences.length === 0 ? (
        <EmptyState
          icon={<MessageSquareQuote className="h-5 w-5" />}
          title="No sentences saved yet"
          description="Save real Japanese sentences with English & Marathi translations and connect them to your vocabulary."
          action={
            <Button variant="primary" onClick={openAddModal}>
              <Plus className="h-4 w-4" />
              Add Your First Sentence
            </Button>
          }
        />
      ) : filteredSentences.length === 0 ? (
        <EmptyState
          icon={<Search className="h-5 w-5" />}
          title="No matching sentences found"
          description="Try a different search keyword or clear your active filters."
          action={
            <Button variant="secondary" onClick={clearFilters}>
              Clear Filters
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredSentences.map((item) => {
            const linkedVocab = (item.sentence_vocabulary || [])
              .map((link) => link.vocabulary)
              .filter(Boolean)
            const linkedGrammar = (item.sentence_grammar || [])
              .map((link) => link.grammar)
              .filter(Boolean)

            return (
              <Card key={item.id} className="p-5">
                {/* Top Row: Sentence + Controls */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <p className="font-jp text-lg font-semibold text-ink">
                        {item.japanese_sentence}
                      </p>
                      <SpeakButton
                        text={item.japanese_sentence}
                        showSlow
                        label="Pronounce sentence"
                      />
                    </div>
                    {item.hiragana && (
                      <p className="font-jp text-sm text-ink-muted">
                        {item.hiragana}
                      </p>
                    )}
                    {item.romaji && (
                      <p className="text-xs text-ink-muted">{item.romaji}</p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {item.jlpt_level && (
                      <Badge tone="accent">{item.jlpt_level}</Badge>
                    )}
                    <Badge tone="neutral">
                      {DIFFICULTY_LABELS[item.difficulty_level] ||
                        item.difficulty_level}
                    </Badge>
                    <select
                      value={item.status}
                      onChange={(e) =>
                        handleStatusChange(item.id, e.target.value)
                      }
                      aria-label="Change sentence status"
                      className={`cursor-pointer rounded-md border px-2 py-0.5 text-xs font-medium outline-none ${
                        STATUS_SELECT_STYLES[item.status] ||
                        STATUS_SELECT_STYLES.learning
                      }`}
                    >
                      <option value="learning">Learning</option>
                      <option value="learned">Learned</option>
                      <option value="difficult">Difficult</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      title="Edit sentence"
                      className="cursor-pointer rounded-lg p-1.5 text-ink-muted hover:bg-paper hover:text-ink"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSentence(item)}
                      title="Delete sentence"
                      className="cursor-pointer rounded-lg p-1.5 text-ink-muted hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Translations */}
                <div className="mt-3 space-y-1 border-t border-line pt-3">
                  <p className="text-sm font-medium text-ink">
                    {item.english_translation}
                  </p>
                  {item.marathi_translation && (
                    <p className="text-xs text-ink-muted">
                      <span className="font-medium text-ink/80">Marathi:</span>{' '}
                      {item.marathi_translation}
                    </p>
                  )}
                </div>

                {/* Grammar Explanation */}
                {item.grammar_explanation && (
                  <div className="mt-3 rounded-xl border border-line bg-paper px-3.5 py-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      Grammar Note
                    </p>
                    <p className="mt-0.5 whitespace-pre-line text-xs text-ink">
                      {item.grammar_explanation}
                    </p>
                  </div>
                )}

                {/* Linked Vocabulary, Grammar & Personal Notes */}
                {(linkedVocab.length > 0 ||
                  linkedGrammar.length > 0 ||
                  item.notes) && (
                  <div className="mt-3 space-y-2 border-t border-line pt-3">
                    {(linkedVocab.length > 0 || linkedGrammar.length > 0) && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {linkedVocab.map((word) => (
                          <span
                            key={word.id}
                            className="rounded-md border border-line bg-paper px-2 py-0.5 text-xs text-ink"
                          >
                            <span className="font-jp font-medium">
                              {word.japanese_word}
                            </span>{' '}
                            <span className="text-ink-muted">
                              ({word.primary_meaning})
                            </span>
                          </span>
                        ))}
                        {linkedGrammar.map((rule) => (
                          <span
                            key={rule.id}
                            className="rounded-md border border-accent/20 bg-accent-soft px-2 py-0.5 text-xs text-accent"
                          >
                            <span className="font-jp font-medium">
                              {rule.pattern}
                            </span>
                          </span>
                        ))}
                      </div>
                    )}

                    {item.notes && (
                      <p className="text-xs text-ink-muted">{item.notes}</p>
                    )}
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}

      <SentenceFormModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setEditingSentence(null)
        }}
        onSave={handleSaveSentence}
        vocabularyList={vocabularyList}
        grammarList={grammarList}
        initialData={editingSentence}
      />
    </div>
  )
}

export default SentencesPage