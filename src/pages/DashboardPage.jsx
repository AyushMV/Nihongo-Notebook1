import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookText,
  Languages,
  MessageSquareQuote,
  FileText,
  Flame,
  RotateCw,
  ArrowRight,
  Plus,
  Loader2,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { getDashboardAndStats } from '../services/statsService'
import PageHeader from '../components/ui/PageHeader'
import Card from '../components/ui/Card'
import StatCard from '../components/ui/StatCard'
import Button from '../components/ui/Button'
import Badge from '../components/ui/Badge'

function ProgressRow({ label, current, total }) {
  const percentage = total > 0 ? Math.round((current / total) * 100) : 0

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className="font-medium text-ink">{label}</span>
        <span className="text-ink-muted">
          {current} / {total} ({percentage}%)
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-paper">
        <div
          className="h-full rounded-full bg-accent transition-all duration-300"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  )
}

function DashboardPage() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadDashboard() {
      try {
        setLoading(true)
        setError('')
        const result = await getDashboardAndStats(user.id)
        setData(result)
      } catch (err) {
        setError(err.message || 'Could not load dashboard stats.')
      } finally {
        setLoading(false)
      }
    }

    loadDashboard()
  }, [user.id])

  const stats = data?.stats || {
    totalVocabulary: 0,
    wordsLearned: 0,
    totalKanji: 0,
    kanjiLearned: 0,
    totalSentences: 0,
    totalGrammar: 0,
    pendingRevision: 0,
    dailyStreak: 0,
  }

  const recentVocabulary = data?.recentVocabulary || []
  const recentKanji = data?.recentKanji || []
  const displayName = data?.profile?.displayName

  const totalMasteryItems = stats.totalVocabulary + stats.totalKanji
  const totalLearnedItems = stats.wordsLearned + stats.kanjiLearned

  return (
    <div className="space-y-6">
      <PageHeader
        japaneseTitle="ダッシュボード"
        title={displayName ? `Welcome back, ${displayName}` : 'Dashboard'}
        description="Here is a quiet overview of your personal Japanese study notebook."
        action={
          <Link to="/revision">
            <Button variant="primary">
              <RotateCw className="h-4 w-4" />
              Start Revision
              {stats.pendingRevision > 0 ? ` (${stats.pendingRevision})` : ''}
            </Button>
          </Link>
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
          Loading your study overview...
        </div>
      ) : (
        <>
          {/* Row 1: Core Notebook Counts */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total Vocabulary"
              value={stats.totalVocabulary}
              subtitle={`${stats.wordsLearned} learned`}
              icon={<BookText className="h-4 w-4" />}
              to="/vocabulary"
            />
            <StatCard
              label="Total Kanji"
              value={stats.totalKanji}
              subtitle={`${stats.kanjiLearned} learned`}
              icon={<Languages className="h-4 w-4" />}
              to="/kanji"
            />
            <StatCard
              label="Total Sentences"
              value={stats.totalSentences}
              subtitle="Saved example bank"
              icon={<MessageSquareQuote className="h-4 w-4" />}
              to="/sentences"
            />
            <StatCard
              label="Grammar Patterns"
              value={stats.totalGrammar}
              subtitle="Notebook rules"
              icon={<FileText className="h-4 w-4" />}
              to="/grammar"
            />
          </section>

          {/* Row 2: Daily Focus & Learning Progress */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Card className="flex flex-col justify-between gap-5">
              <div>
                <h2 className="text-sm font-semibold text-ink">Daily Focus</h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Consistency builds fluency.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between rounded-xl border border-line bg-paper px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent">
                      <Flame className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs text-ink-muted">Daily Streak</p>
                      <p className="text-base font-semibold text-ink">
                        {stats.dailyStreak}{' '}
                        {stats.dailyStreak === 1 ? 'day' : 'days'}
                      </p>
                    </div>
                  </div>
                  <Badge tone={stats.dailyStreak > 0 ? 'accent' : 'neutral'}>
                    {stats.dailyStreak > 0 ? 'Active' : 'Start today'}
                  </Badge>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-line bg-paper px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-ink-muted">
                      <RotateCw className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs text-ink-muted">Pending Revision</p>
                      <p className="text-base font-semibold text-ink">
                        {stats.pendingRevision}{' '}
                        {stats.pendingRevision === 1 ? 'item' : 'items'}
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/revision"
                    className="text-xs font-medium text-accent hover:underline"
                  >
                    Review
                  </Link>
                </div>
              </div>
            </Card>

            <Card className="flex flex-col justify-between gap-5 lg:col-span-2">
              <div>
                <h2 className="text-sm font-semibold text-ink">
                  Learning Progress
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Percentage of saved words and Kanji marked as Learned.
                </p>
              </div>

              <div className="space-y-4">
                <ProgressRow
                  label="Words Learned"
                  current={stats.wordsLearned}
                  total={stats.totalVocabulary}
                />
                <ProgressRow
                  label="Kanji Learned"
                  current={stats.kanjiLearned}
                  total={stats.totalKanji}
                />
                <ProgressRow
                  label="Overall Mastery"
                  current={totalLearnedItems}
                  total={totalMasteryItems}
                />
              </div>
            </Card>
          </section>

          {/* Row 3: Recently Added Vocabulary & Recently Studied Kanji */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-ink">
                  Recently Added Vocabulary
                </h2>
                <Link
                  to="/vocabulary"
                  className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink"
                >
                  View all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {recentVocabulary.length === 0 ? (
                <div className="rounded-xl border border-dashed border-line bg-paper/60 px-4 py-8 text-center">
                  <p className="text-sm text-ink-muted">
                    No vocabulary words saved yet.
                  </p>
                  <Link to="/vocabulary" className="mt-3 inline-block">
                    <Button variant="secondary" size="sm">
                      <Plus className="h-3.5 w-3.5" />
                      Go to Vocabulary
                    </Button>
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-line">
                  {recentVocabulary.map((word) => (
                    <li
                      key={word.id}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-jp text-sm font-medium text-ink">
                          {word.japanese_word}
                        </p>
                        <p className="truncate font-jp text-xs text-ink-muted">
                          {word.hiragana}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <p className="max-w-36 truncate text-xs text-ink-muted">
                          {word.primary_meaning}
                        </p>
                        {word.jlpt_level && (
                          <Badge tone="accent">{word.jlpt_level}</Badge>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-ink">
                  Recently Studied Kanji
                </h2>
                <Link
                  to="/kanji"
                  className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink"
                >
                  View all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {recentKanji.length === 0 ? (
                <div className="rounded-xl border border-dashed border-line bg-paper/60 px-4 py-8 text-center">
                  <p className="text-sm text-ink-muted">
                    No Kanji entries studied yet.
                  </p>
                  <Link to="/kanji" className="mt-3 inline-block">
                    <Button variant="secondary" size="sm">
                      <Plus className="h-3.5 w-3.5" />
                      Go to Kanji
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {recentKanji.map((item) => (
                    <Link
                      key={item.id}
                      to="/kanji"
                      className="rounded-xl border border-line bg-paper p-3 text-center transition-colors hover:border-ink-muted/40"
                    >
                      <p className="font-jp text-2xl font-medium text-ink">
                        {item.character}
                      </p>
                      <p className="mt-1 truncate text-xs text-ink-muted">
                        {item.primary_meaning}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </Card>
          </section>
        </>
      )}
    </div>
  )
}

export default DashboardPage