import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BookText,
  FileText,
  Languages,
  Loader2,
  MessageSquareQuote,
  Search,
  X,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { filterSearchIndex, loadSearchIndex } from '../../services/searchService'
import Badge from '../ui/Badge'

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'vocabulary', label: 'Vocabulary' },
  { key: 'kanji', label: 'Kanji' },
  { key: 'sentences', label: 'Sentences' },
  { key: 'grammar', label: 'Grammar' },
]

function GlobalSearchContent({ onClose }) {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [query, setQuery] = useState('')
  const [activeTab, setActiveTab] = useState('all')
  const [index, setIndex] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function fetchIndex() {
      try {
        const data = await loadSearchIndex(user.id)
        if (!cancelled) setIndex(data)
      } catch (err) {
        if (!cancelled) setError(err.message || 'Could not load search index.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchIndex()

    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      cancelled = true
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [user.id, onClose])

  const results = useMemo(() => {
    if (!index) {
      return { vocabulary: [], kanji: [], sentences: [], grammar: [] }
    }
    return filterSearchIndex(index, query)
  }, [index, query])

  const totalMatches =
    results.vocabulary.length +
    results.kanji.length +
    results.sentences.length +
    results.grammar.length

  function goToModule(path) {
    onClose()
    navigate(path)
  }

  const showVocab =
    (activeTab === 'all' || activeTab === 'vocabulary') &&
    results.vocabulary.length > 0
  const showKanji =
    (activeTab === 'all' || activeTab === 'kanji') && results.kanji.length > 0
  const showSentences =
    (activeTab === 'all' || activeTab === 'sentences') &&
    results.sentences.length > 0
  const showGrammar =
    (activeTab === 'all' || activeTab === 'grammar') &&
    results.grammar.length > 0

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-14 sm:pt-20">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/30 backdrop-blur-[1px]"
      />

      {/* Search Dialog */}
      <div className="relative z-10 flex max-h-[80vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-xl">
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 border-b border-line px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-ink-muted" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search vocabulary, Kanji, sentences, or grammar (日本語 / English / Romaji)..."
            className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="cursor-pointer rounded p-1 text-ink-muted hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-md border border-line bg-paper px-1.5 py-0.5 text-[11px] text-ink-muted hover:text-ink"
          >
            Esc
          </button>
        </div>

        {/* Category Filter Pills */}
        {query.trim() && !loading && (
          <div className="flex flex-wrap items-center gap-1.5 border-b border-line bg-paper/60 px-4 py-2">
            {TABS.map((tab) => {
              const count =
                tab.key === 'all' ? totalMatches : results[tab.key].length
              const isActive = activeTab === tab.key

              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-accent-soft text-accent'
                      : 'text-ink-muted hover:bg-surface hover:text-ink'
                  }`}
                >
                  {tab.label} ({count})
                </button>
              )
            })}
          </div>
        )}

        {/* Results Body */}
        <div className="flex-1 overflow-y-auto p-4">
          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-12 text-xs text-ink-muted">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-accent" />
              Loading your notebook...
            </div>
          ) : !query.trim() ? (
            <div className="py-10 text-center">
              <p className="font-jp text-sm font-medium text-ink">
                日本語・ひらがな・漢字・Romaji・English
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Start typing to search across your entire Nihongo Notebook.
              </p>
            </div>
          ) : totalMatches === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-ink">
                No matches for &ldquo;{query}&rdquo;
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Try searching by Hiragana, Kanji, Romaji, or English meaning.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Vocabulary Matches */}
              {showVocab && (
                <div>
                  <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    <BookText className="h-3.5 w-3.5" />
                    Vocabulary ({results.vocabulary.length})
                  </p>
                  <div className="space-y-1.5">
                    {results.vocabulary.map((word) => (
                      <button
                        key={word.id}
                        type="button"
                        onClick={() => goToModule('/vocabulary')}
                        className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-line bg-paper/60 px-3.5 py-2.5 text-left transition-colors hover:border-ink-muted/40 hover:bg-paper"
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
                            {word.marathi_meaning
                              ? ` • ${word.marathi_meaning}`
                              : ''}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {word.jlpt_level && (
                            <Badge tone="accent">{word.jlpt_level}</Badge>
                          )}
                          <ArrowRight className="h-3.5 w-3.5 text-ink-muted" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Kanji Matches */}
              {showKanji && (
                <div>
                  <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    <Languages className="h-3.5 w-3.5" />
                    Kanji ({results.kanji.length})
                  </p>
                  <div className="space-y-1.5">
                    {results.kanji.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => goToModule('/kanji')}
                        className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-line bg-paper/60 px-3.5 py-2.5 text-left transition-colors hover:border-ink-muted/40 hover:bg-paper"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-surface font-jp text-xl font-medium text-ink">
                            {item.character}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-ink">
                              {item.primary_meaning}
                            </p>
                            {item.kanji_readings?.length > 0 && (
                              <p className="truncate font-jp text-xs text-ink-muted">
                                {item.kanji_readings
                                  .map((r) => r.reading)
                                  .join('、')}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {item.jlpt_level && (
                            <Badge tone="accent">{item.jlpt_level}</Badge>
                          )}
                          <ArrowRight className="h-3.5 w-3.5 text-ink-muted" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Sentence Matches */}
              {showSentences && (
                <div>
                  <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    <MessageSquareQuote className="h-3.5 w-3.5" />
                    Sentences ({results.sentences.length})
                  </p>
                  <div className="space-y-1.5">
                    {results.sentences.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => goToModule('/sentences')}
                        className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-line bg-paper/60 px-3.5 py-2.5 text-left transition-colors hover:border-ink-muted/40 hover:bg-paper"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-jp text-sm font-medium text-ink">
                            {s.japanese_sentence}
                          </p>
                          <p className="truncate text-xs text-ink-muted">
                            {s.english_translation}
                          </p>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Grammar Matches */}
              {showGrammar && (
                <div>
                  <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    <FileText className="h-3.5 w-3.5" />
                    Grammar ({results.grammar.length})
                  </p>
                  <div className="space-y-1.5">
                    {results.grammar.map((rule) => (
                      <button
                        key={rule.id}
                        type="button"
                        onClick={() => goToModule('/grammar')}
                        className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-line bg-paper/60 px-3.5 py-2.5 text-left transition-colors hover:border-ink-muted/40 hover:bg-paper"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-jp text-sm font-medium text-ink">
                            {rule.pattern}
                          </p>
                          <p className="truncate text-xs text-ink-muted">
                            {rule.meaning}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {rule.jlpt_level && (
                            <Badge tone="accent">{rule.jlpt_level}</Badge>
                          )}
                          <ArrowRight className="h-3.5 w-3.5 text-ink-muted" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function GlobalSearchModal({ isOpen, onClose }) {
  if (!isOpen) return null
  return <GlobalSearchContent onClose={onClose} />
}

export default GlobalSearchModal