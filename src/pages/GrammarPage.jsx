import { useEffect, useMemo, useState } from 'react'
import {
  FileText,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import {
  createGrammar,
  deleteGrammar,
  getGrammar,
  updateGrammar,
  updateGrammarStatus,
} from '../services/grammarService'
import PageHeader from '../components/ui/PageHeader'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import EmptyState from '../components/ui/EmptyState'
import GrammarFormModal from '../components/grammar/GrammarFormModal'
import SpeakButton from '../components/ui/SpeakButton'

const STATUS_SELECT_STYLES = {
  learning: 'border-amber-200 bg-amber-50 text-amber-800',
  learned: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  difficult: 'border-rose-200 bg-rose-50 text-rose-800',
}

const SELECT_CLASS =
  'rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent'

function ExampleGroup({ title, items }) {
  if (!items || items.length === 0) return null

  return (
    <div className="rounded-xl border border-line bg-paper px-3.5 py-2.5">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
        {title}
      </p>
      <ul className="mt-1.5 space-y-2">
        {items.map((ex, idx) => (
          <li key={idx} className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              {ex.jp && <p className="font-jp text-sm text-ink">{ex.jp}</p>}
              {ex.en && <p className="text-xs text-ink-muted">{ex.en}</p>}
            </div>
            {ex.jp && (
              <SpeakButton
                text={ex.jp}
                size="sm"
                label="Pronounce grammar example"
              />
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

function GrammarPage() {
  const { user } = useAuth()

  const [grammarList, setGrammarList] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Search & filters
  const [searchQuery, setSearchQuery] = useState('')
  const [jlptFilter, setJlptFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingGrammar, setEditingGrammar] = useState(null)

  useEffect(() => {
    async function loadGrammar() {
      try {
        setLoading(true)
        setError('')
        const data = await getGrammar(user.id)
        setGrammarList(data)
      } catch (err) {
        setError(err.message || 'Failed to load grammar patterns.')
      } finally {
        setLoading(false)
      }
    }

    loadGrammar()
  }, [user.id])

  const filteredGrammar = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()

    return grammarList.filter((item) => {
      if (jlptFilter && item.jlpt_level !== jlptFilter) return false
      if (statusFilter && item.status !== statusFilter) return false
      if (!q) return true

      const allExamples = [
        ...(item.positive_examples || []),
        ...(item.negative_examples || []),
        ...(item.past_examples || []),
      ]

      const searchable = [
        item.pattern,
        item.meaning,
        item.structure,
        item.explanation,
        item.related_grammar,
        item.notes,
        ...allExamples.flatMap((ex) => [ex.jp, ex.en]),
      ]

      return searchable.some((val) => val && val.toLowerCase().includes(q))
    })
  }, [grammarList, searchQuery, jlptFilter, statusFilter])

  const hasActiveFilters = Boolean(searchQuery || jlptFilter || statusFilter)

  function clearFilters() {
    setSearchQuery('')
    setJlptFilter('')
    setStatusFilter('')
  }

  function openAddModal() {
    setEditingGrammar(null)
    setIsModalOpen(true)
  }

  function openEditModal(item) {
    setEditingGrammar(item)
    setIsModalOpen(true)
  }

  async function handleSaveGrammar(formData) {
    if (editingGrammar) {
      const updated = await updateGrammar(user.id, editingGrammar.id, formData)
      setGrammarList((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      )
    } else {
      const created = await createGrammar(user.id, formData)
      setGrammarList((prev) => [created, ...prev])
    }
  }

  async function handleStatusChange(grammarId, newStatus) {
    setError('')
    try {
      await updateGrammarStatus(user.id, grammarId, newStatus)
      setGrammarList((prev) =>
        prev.map((item) =>
          item.id === grammarId ? { ...item, status: newStatus } : item
        )
      )
    } catch (err) {
      setError(err.message || 'Could not update grammar status.')
    }
  }

  async function handleDeleteGrammar(item) {
    const confirmed = window.confirm(
      `Delete grammar pattern "${item.pattern}"? This cannot be undone.`
    )
    if (!confirmed) return

    setError('')
    try {
      await deleteGrammar(user.id, item.id)
      setGrammarList((prev) => prev.filter((g) => g.id !== item.id))
    } catch (err) {
      setError(err.message || 'Could not delete grammar pattern.')
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        japaneseTitle="文法"
        title="Grammar Notebook"
        description="Organize Japanese grammar patterns, structures, and positive, negative, and past examples."
        action={
          <Button variant="primary" onClick={openAddModal}>
            <Plus className="h-4 w-4" />
            Add Grammar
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
            placeholder="Search grammar patterns, meanings, structures, or examples..."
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
              Showing {filteredGrammar.length} of {grammarList.length}{' '}
              {grammarList.length === 1 ? 'pattern' : 'patterns'}
            </span>
          )}
        </div>
      </div>

      {/* Grammar Cards */}
      {loading ? (
        <div className="flex items-center justify-center py-16 text-sm text-ink-muted">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-accent" />
          Loading your grammar notebook...
        </div>
      ) : grammarList.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-5 w-5" />}
          title="No grammar patterns yet"
          description="Record your first Japanese grammar pattern with its sentence structure and positive, negative, and past examples."
          action={
            <Button variant="primary" onClick={openAddModal}>
              <Plus className="h-4 w-4" />
              Add Your First Pattern
            </Button>
          }
        />
      ) : filteredGrammar.length === 0 ? (
        <EmptyState
          icon={<Search className="h-5 w-5" />}
          title="No matching grammar patterns"
          description="Try a different search term or clear your filters."
          action={
            <Button variant="secondary" onClick={clearFilters}>
              Clear Filters
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredGrammar.map((item) => {
            const linkedSentences = (item.sentence_grammar || [])
              .map((link) => link.sentences)
              .filter(Boolean)

            const hasExamples =
              item.positive_examples?.length > 0 ||
              item.negative_examples?.length > 0 ||
              item.past_examples?.length > 0

            return (
              <Card key={item.id} className="p-5">
                {/* Top Header */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <h2 className="font-jp text-xl font-semibold text-ink">
                      {item.pattern}
                    </h2>
                    <p className="mt-0.5 text-sm font-medium text-accent">
                      {item.meaning}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {item.jlpt_level && (
                      <Badge tone="accent">{item.jlpt_level}</Badge>
                    )}
                    <select
                      value={item.status}
                      onChange={(e) =>
                        handleStatusChange(item.id, e.target.value)
                      }
                      aria-label="Change grammar status"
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
                      title="Edit grammar"
                      className="cursor-pointer rounded-lg p-1.5 text-ink-muted hover:bg-paper hover:text-ink"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteGrammar(item)}
                      title="Delete grammar"
                      className="cursor-pointer rounded-lg p-1.5 text-ink-muted hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Structure Formula */}
                {item.structure && (
                  <div className="mt-3 inline-block rounded-lg border border-line bg-paper px-3 py-1.5 font-jp text-xs font-medium text-ink">
                    <span className="mr-1.5 text-ink-muted">Structure:</span>
                    {item.structure}
                  </div>
                )}

                {/* Explanation */}
                {item.explanation && (
                  <p className="mt-3 whitespace-pre-line text-sm text-ink-muted">
                    {item.explanation}
                  </p>
                )}

                {/* Positive / Negative / Past Examples */}
                {hasExamples && (
                  <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
                    <ExampleGroup
                      title="Positive"
                      items={item.positive_examples}
                    />
                    <ExampleGroup
                      title="Negative"
                      items={item.negative_examples}
                    />
                    <ExampleGroup title="Past" items={item.past_examples} />
                  </div>
                )}

                {/* Linked Sentences from Sentences module */}
                {linkedSentences.length > 0 && (
                  <div className="mt-3 border-t border-line pt-3">
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      Linked Sentences ({linkedSentences.length})
                    </p>
                    <div className="space-y-1">
                      {linkedSentences.map((s) => (
                        <p key={s.id} className="text-xs text-ink-muted">
                          <span className="font-jp font-medium text-ink">
                            {s.japanese_sentence}
                          </span>{' '}
                          — {s.english_translation}
                        </p>
                      ))}
                    </div>
                  </div>
                )}

                {/* Related Grammar & Notes */}
                {(item.related_grammar || item.notes) && (
                  <div className="mt-3 space-y-1 border-t border-line pt-3 text-xs text-ink-muted">
                    {item.related_grammar && (
                      <p>
                        <span className="font-medium text-ink/80">
                          Related:
                        </span>{' '}
                        <span className="font-jp">{item.related_grammar}</span>
                      </p>
                    )}
                    {item.notes && (
                      <p className="whitespace-pre-line">{item.notes}</p>
                    )}
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}

      <GrammarFormModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setEditingGrammar(null)
        }}
        onSave={handleSaveGrammar}
        initialData={editingGrammar}
      />
    </div>
  )
}

export default GrammarPage