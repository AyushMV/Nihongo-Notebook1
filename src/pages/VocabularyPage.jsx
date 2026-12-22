import { useEffect, useMemo, useState } from 'react'
import { BookText, Loader2, Plus, Search, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import {
  createVocabulary,
  deleteVocabulary,
  getVocabulary,
  updateVocabulary,
  updateVocabularyStatus,
} from '../services/vocabularyService'
import PageHeader from '../components/ui/PageHeader'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import VocabularyCard from '../components/vocabulary/VocabularyCard'
import VocabularyFormModal from '../components/vocabulary/VocabularyFormModal'

const SELECT_CLASS =
  'rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent'

function VocabularyPage() {
  const { user } = useAuth()

  const [words, setWords] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Search and filter states
  const [searchQuery, setSearchQuery] = useState('')
  const [jlptFilter, setJlptFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  // Modal state (editingWord === null means "Add New", otherwise "Edit")
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingWord, setEditingWord] = useState(null)

  useEffect(() => {
    async function loadWords() {
      try {
        setLoading(true)
        setError('')
        const data = await getVocabulary(user.id)
        setWords(data)
      } catch (err) {
        setError(err.message || 'Failed to load vocabulary.')
      } finally {
        setLoading(false)
      }
    }

    loadWords()
  }, [user.id])

  // Search across Japanese, Hiragana, Kanji, Romaji, English, Marathi, and Tags
  const filteredWords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()

    return words.filter((word) => {
      if (jlptFilter && word.jlpt_level !== jlptFilter) return false
      if (typeFilter && word.word_type !== typeFilter) return false
      if (statusFilter && word.status !== statusFilter) return false

      if (!q) return true

      const searchableFields = [
        word.japanese_word,
        word.hiragana,
        word.kanji,
        word.romaji,
        word.primary_meaning,
        word.marathi_meaning,
        ...(word.vocabulary_meanings || []).map((m) => m.meaning),
        ...(word.tags || []),
      ]

      return searchableFields.some(
        (field) => field && field.toLowerCase().includes(q)
      )
    })
  }, [words, searchQuery, jlptFilter, typeFilter, statusFilter])

  const hasActiveFilters = Boolean(
    searchQuery || jlptFilter || typeFilter || statusFilter
  )

  function clearFilters() {
    setSearchQuery('')
    setJlptFilter('')
    setTypeFilter('')
    setStatusFilter('')
  }

  function openAddModal() {
    setEditingWord(null)
    setIsModalOpen(true)
  }

  function openEditModal(word) {
    setEditingWord(word)
    setIsModalOpen(true)
  }

  function closeModal() {
    setIsModalOpen(false)
    setEditingWord(null)
  }

  async function handleSaveWord(formData) {
    if (editingWord) {
      const updated = await updateVocabulary(user.id, editingWord.id, formData)
      setWords((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      )
    } else {
      const created = await createVocabulary(user.id, formData)
      setWords((prev) => [created, ...prev])
    }
  }

  async function handleStatusChange(wordId, newStatus) {
    setError('')
    try {
      await updateVocabularyStatus(user.id, wordId, newStatus)
      setWords((prev) =>
        prev.map((item) =>
          item.id === wordId ? { ...item, status: newStatus } : item
        )
      )
    } catch (err) {
      setError(err.message || 'Could not update status.')
    }
  }

  async function handleDeleteWord(word) {
    const confirmed = window.confirm(
      `Delete "${word.japanese_word}" (${word.primary_meaning})? This cannot be undone.`
    )
    if (!confirmed) return

    setError('')
    try {
      await deleteVocabulary(user.id, word.id)
      setWords((prev) => prev.filter((item) => item.id !== word.id))
    } catch (err) {
      setError(err.message || 'Could not delete vocabulary word.')
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        japaneseTitle="語彙"
        title="Vocabulary"
        description="Save, search, and organize Japanese words with readings, meanings, and JLPT tags."
        action={
          <Button variant="primary" onClick={openAddModal}>
            <Plus className="h-4 w-4" />
            Add Word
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
            placeholder="Search by Japanese, Hiragana, Kanji, Romaji, English, or tag..."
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
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className={SELECT_CLASS}
          >
            <option value="">All Categories</option>
            <option value="noun">Noun</option>
            <option value="verb">Verb</option>
            <option value="i-adjective">i-Adjective</option>
            <option value="na-adjective">na-Adjective</option>
            <option value="adverb">Adverb</option>
            <option value="particle">Particle</option>
            <option value="expression">Expression</option>
            <option value="other">Other</option>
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
              Showing {filteredWords.length} of {words.length}{' '}
              {words.length === 1 ? 'word' : 'words'}
            </span>
          )}
        </div>
      </div>

      {/* Word List */}
      {loading ? (
        <div className="flex items-center justify-center py-16 text-sm text-ink-muted">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-accent" />
          Loading your vocabulary...
        </div>
      ) : words.length === 0 ? (
        <EmptyState
          icon={<BookText className="h-5 w-5" />}
          title="No vocabulary words yet"
          description="Add your first Japanese word—with or without Kanji—to begin building your personal dictionary."
          action={
            <Button variant="primary" onClick={openAddModal}>
              <Plus className="h-4 w-4" />
              Add Your First Word
            </Button>
          }
        />
      ) : filteredWords.length === 0 ? (
        <EmptyState
          icon={<Search className="h-5 w-5" />}
          title="No matching words found"
          description="Try a different search term or clear your active filters."
          action={
            <Button variant="secondary" onClick={clearFilters}>
              Clear Filters
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredWords.map((word) => (
            <VocabularyCard
              key={word.id}
              word={word}
              onEdit={openEditModal}
              onDelete={handleDeleteWord}
              onStatusChange={handleStatusChange}
            />
          ))}
        </div>
      )}

      <VocabularyFormModal
        isOpen={isModalOpen}
        onClose={closeModal}
        onSave={handleSaveWord}
        initialData={editingWord}
      />
    </div>
  )
}

export default VocabularyPage