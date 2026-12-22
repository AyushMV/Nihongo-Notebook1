import { useEffect, useMemo, useState } from 'react'
import {
  Languages,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import {
  createKanji,
  deleteKanji,
  getKanji,
  markKanjiStudied,
  updateKanji,
  updateKanjiStatus,
} from '../services/kanjiService'
import { getVocabulary } from '../services/vocabularyService'
import PageHeader from '../components/ui/PageHeader'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import EmptyState from '../components/ui/EmptyState'
import KanjiFormModal from '../components/kanji/KanjiFormModal'
import KanjiDetailModal from '../components/kanji/KanjiDetailModal'
import KanjiFlashcardModal from '../components/kanji/KanjiFlashcardModal'

const STATUS_TONE = {
  learning: 'warning',
  learned: 'success',
  difficult: 'danger',
}

const SELECT_CLASS =
  'rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent'

function KanjiPage() {
  const { user } = useAuth()

  const [kanjiList, setKanjiList] = useState([])
  const [vocabularyList, setVocabularyList] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Search & filters
  const [searchQuery, setSearchQuery] = useState('')
  const [jlptFilter, setJlptFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingKanji, setEditingKanji] = useState(null)
  const [selectedKanjiId, setSelectedKanjiId] = useState(null)
  const [isFlashcardOpen, setIsFlashcardOpen] = useState(false)

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true)
        setError('')
        const [kanjiData, vocabData] = await Promise.all([
          getKanji(user.id),
          getVocabulary(user.id),
        ])
        setKanjiList(kanjiData)
        setVocabularyList(vocabData)
      } catch (err) {
        setError(err.message || 'Failed to load Kanji.')
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [user.id])

  // Keep detail modal synced with latest kanjiList state
  const selectedKanji = useMemo(
    () => kanjiList.find((k) => k.id === selectedKanjiId) || null,
    [kanjiList, selectedKanjiId]
  )

  const learnedCount = useMemo(
    () => kanjiList.filter((k) => k.status === 'learned').length,
    [kanjiList]
  )

  const filteredKanji = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()

    return kanjiList.filter((item) => {
      if (jlptFilter && item.jlpt_level !== jlptFilter) return false
      if (statusFilter && item.status !== statusFilter) return false
      if (!q) return true

      const searchable = [
        item.character,
        item.primary_meaning,
        item.radical,
        ...(item.kanji_meanings || []).map((m) => m.meaning),
        ...(item.kanji_readings || []).flatMap((r) => [
          r.reading,
          r.hiragana,
          r.romaji,
        ]),
        ...(item.vocabulary_kanji || []).flatMap((link) => [
          link.vocabulary?.japanese_word,
          link.vocabulary?.primary_meaning,
        ]),
      ]

      return searchable.some((val) => val && val.toLowerCase().includes(q))
    })
  }, [kanjiList, searchQuery, jlptFilter, statusFilter])

  const hasActiveFilters = Boolean(searchQuery || jlptFilter || statusFilter)

  function clearFilters() {
    setSearchQuery('')
    setJlptFilter('')
    setStatusFilter('')
  }

  function openAddModal() {
    setEditingKanji(null)
    setIsFormOpen(true)
  }

  function openEditModal(item) {
    setSelectedKanjiId(null)
    setEditingKanji(item)
    setIsFormOpen(true)
  }

  function openDetail(item) {
    setSelectedKanjiId(item.id)
    markKanjiStudied(user.id, item.id)
  }

  async function handleSaveKanji(formData) {
    if (editingKanji) {
      const updated = await updateKanji(user.id, editingKanji.id, formData)
      setKanjiList((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      )
    } else {
      const created = await createKanji(user.id, formData)
      setKanjiList((prev) => [created, ...prev])
    }
  }

  async function handleStatusChange(kanjiId, newStatus) {
    setError('')
    try {
      await updateKanjiStatus(user.id, kanjiId, newStatus)
      setKanjiList((prev) =>
        prev.map((item) =>
          item.id === kanjiId ? { ...item, status: newStatus } : item
        )
      )
    } catch (err) {
      setError(err.message || 'Could not update Kanji status.')
    }
  }

  async function handleDeleteKanji(item) {
    const confirmed = window.confirm(
      `Delete Kanji "${item.character}" (${item.primary_meaning})? This cannot be undone.`
    )
    if (!confirmed) return

    setError('')
    try {
      await deleteKanji(user.id, item.id)
      setKanjiList((prev) => prev.filter((k) => k.id !== item.id))
      if (selectedKanjiId === item.id) {
        setSelectedKanjiId(null)
      }
    } catch (err) {
      setError(err.message || 'Could not delete Kanji.')
    }
  }

  const progressPct =
    kanjiList.length > 0
      ? Math.round((learnedCount / kanjiList.length) * 100)
      : 0

  return (
    <div className="space-y-5">
      <PageHeader
        japaneseTitle="漢字"
        title="Kanji"
        description="Study individual Kanji, stroke order diagrams, readings, and connected vocabulary."
        action={
          <div className="flex flex-wrap items-center gap-2">
            {filteredKanji.length > 0 && (
              <Button
                variant="secondary"
                onClick={() => setIsFlashcardOpen(true)}
              >
                <Layers className="h-4 w-4" />
                Flashcards ({filteredKanji.length})
              </Button>
            )}
            <Button variant="primary" onClick={openAddModal}>
              <Plus className="h-4 w-4" />
              Add Kanji
            </Button>
          </div>
        }
      />

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Kanji Learning Progress Strip */}
      {!loading && kanjiList.length > 0 && (
        <Card className="p-4">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-ink">Kanji Mastery Progress</span>
            <span className="text-ink-muted">
              {learnedCount} / {kanjiList.length} learned ({progressPct}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-paper">
            <div
              className="h-full rounded-full bg-accent transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </Card>
      )}

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-xs">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Kanji, meaning, Onyomi/Kunyomi, Hiragana, Romaji, or radical..."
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
              Showing {filteredKanji.length} of {kanjiList.length} Kanji
            </span>
          )}
        </div>
      </div>

      {/* Kanji Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-16 text-sm text-ink-muted">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-accent" />
          Loading your Kanji library...
        </div>
      ) : kanjiList.length === 0 ? (
        <EmptyState
          icon={<Languages className="h-5 w-5" />}
          title="No Kanji saved yet"
          description="Add your first Kanji character with Onyomi/Kunyomi readings and connect it to your vocabulary."
          action={
            <Button variant="primary" onClick={openAddModal}>
              <Plus className="h-4 w-4" />
              Add Your First Kanji
            </Button>
          }
        />
      ) : filteredKanji.length === 0 ? (
        <EmptyState
          icon={<Search className="h-5 w-5" />}
          title="No matching Kanji found"
          description="Try searching another reading or meaning, or clear your filters."
          action={
            <Button variant="secondary" onClick={clearFilters}>
              Clear Filters
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredKanji.map((item) => {
            const onyomi = (item.kanji_readings || []).filter(
              (r) => r.reading_type === 'onyomi'
            )
            const kunyomi = (item.kanji_readings || []).filter(
              (r) => r.reading_type === 'kunyomi'
            )
            const linkedWords = (item.vocabulary_kanji || [])
              .map((link) => link.vocabulary)
              .filter(Boolean)

            return (
              <Card
                key={item.id}
                className="flex flex-col justify-between p-5 transition-colors hover:border-ink-muted/40"
              >
                {/* Clickable top section opens Stroke Order & Detail modal */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => openDetail(item)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') openDetail(item)
                  }}
                  className="cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-line bg-paper font-jp text-3xl font-medium text-ink">
                        {item.character}
                      </div>
                      <div className="min-w-0">
                        <h2 className="truncate text-base font-semibold text-ink">
                          {item.primary_meaning}
                        </h2>
                        {item.kanji_meanings?.length > 0 && (
                          <p className="truncate text-xs text-ink-muted">
                            {item.kanji_meanings
                              .map((m) => m.meaning)
                              .join(', ')}
                          </p>
                        )}
                        {item.stroke_count && (
                          <p className="mt-1 text-[11px] text-ink-muted">
                            {item.stroke_count} strokes
                            {item.radical ? ` • ${item.radical}` : ''}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      {item.jlpt_level && (
                        <Badge tone="accent">{item.jlpt_level}</Badge>
                      )}
                      <Badge tone={STATUS_TONE[item.status] || 'neutral'}>
                        {item.status}
                      </Badge>
                    </div>
                  </div>

                  {/* Readings */}
                  {(onyomi.length > 0 || kunyomi.length > 0) && (
                    <div className="mt-3.5 space-y-1 border-t border-line pt-3 text-xs">
                      {onyomi.length > 0 && (
                        <p className="truncate text-ink-muted">
                          <span className="font-medium text-ink">On:</span>{' '}
                          <span className="font-jp">
                            {onyomi.map((r) => r.reading).join('、')}
                          </span>
                        </p>
                      )}
                      {kunyomi.length > 0 && (
                        <p className="truncate text-ink-muted">
                          <span className="font-medium text-ink">Kun:</span>{' '}
                          <span className="font-jp">
                            {kunyomi.map((r) => r.reading).join('、')}
                          </span>
                        </p>
                      )}
                    </div>
                  )}

                  {/* Linked Vocabulary */}
                  {linkedWords.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line pt-3">
                      {linkedWords.map((word) => (
                        <span
                          key={word.id}
                          className="rounded-md border border-line bg-paper px-2 py-0.5 font-jp text-xs text-ink"
                        >
                          {word.japanese_word}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Card Footer Actions */}
                <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5">
                  <button
                    type="button"
                    onClick={() => openDetail(item)}
                    className="cursor-pointer text-xs font-medium text-accent hover:underline"
                  >
                    Stroke order & details
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      title="Edit Kanji"
                      className="cursor-pointer rounded-lg p-1.5 text-ink-muted hover:bg-paper hover:text-ink"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteKanji(item)}
                      title="Delete Kanji"
                      className="cursor-pointer rounded-lg p-1.5 text-ink-muted hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* Modals */}
      <KanjiFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false)
          setEditingKanji(null)
        }}
        onSave={handleSaveKanji}
        vocabularyList={vocabularyList}
        initialData={editingKanji}
      />

      <KanjiDetailModal
        kanji={selectedKanji}
        onClose={() => setSelectedKanjiId(null)}
        onEdit={openEditModal}
        onDelete={handleDeleteKanji}
        onStatusChange={handleStatusChange}
      />

      <KanjiFlashcardModal
        isOpen={isFlashcardOpen}
        onClose={() => setIsFlashcardOpen(false)}
        cards={filteredKanji}
        onStatusChange={handleStatusChange}
        onStudied={(kanjiId) => markKanjiStudied(user.id, kanjiId)}
      />
    </div>
  )
}

export default KanjiPage