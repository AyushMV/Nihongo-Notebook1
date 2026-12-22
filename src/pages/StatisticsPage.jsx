import { useEffect, useState } from 'react'
import {
  BarChart3,
  Calendar,
  CheckCircle2,
  Flame,
  Loader2,
  Target,
  Trophy,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { getDashboardAndStats } from '../services/statsService'
import PageHeader from '../components/ui/PageHeader'
import Card from '../components/ui/Card'
import StatCard from '../components/ui/StatCard'
import Badge from '../components/ui/Badge'

function StatisticsPage() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadStats() {
      try {
        setLoading(true)
        setError('')
        const result = await getDashboardAndStats(user.id)
        setData(result)
      } catch (err) {
        setError(err.message || 'Could not load statistics.')
      } finally {
        setLoading(false)
      }
    }

    loadStats()
  }, [user.id])

  if (loading) {
    return (
      <div>
        <PageHeader
          japaneseTitle="統計"
          title="Statistics"
          description="Track your streaks, JLPT milestones, and spaced-repetition accuracy."
        />
        <div className="flex items-center justify-center py-16 text-sm text-ink-muted">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-accent" />
          Loading your learning statistics...
        </div>
      </div>
    )
  }

  const stats = data?.stats || {}
  const profile = data?.profile || {}
  const jlptBreakdown = data?.jlptBreakdown || []
  const last7Days = data?.last7Days || []
  const ratingCounts = data?.ratingCounts || {
    again: 0,
    hard: 0,
    good: 0,
    easy: 0,
  }

  const maxDayCount = Math.max(1, ...last7Days.map((d) => d.count))
  const maxJlptTotal = Math.max(1, ...jlptBreakdown.map((j) => j.total))
  const totalRatings =
    ratingCounts.again +
    ratingCounts.hard +
    ratingCounts.good +
    ratingCounts.easy

  return (
    <div className="space-y-6">
      <PageHeader
        japaneseTitle="統計"
        title="Statistics"
        description="Track your consistency, JLPT progress, and flashcard recall accuracy."
      />

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Top Consistency Metrics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Current Streak"
          value={`${profile.dailyStreak || 0}d`}
          subtitle="Consecutive study days"
          icon={<Flame className="h-4 w-4 text-accent" />}
        />
        <StatCard
          label="Longest Streak"
          value={`${profile.longestStreak || 0}d`}
          subtitle="Personal best"
          icon={<Trophy className="h-4 w-4" />}
        />
        <StatCard
          label="Reviews Today"
          value={`${stats.reviewsToday || 0} / ${profile.dailyGoal || 20}`}
          subtitle="Daily revision goal"
          icon={<Target className="h-4 w-4" />}
        />
        <StatCard
          label="Total Reviews"
          value={stats.totalReviews || 0}
          subtitle="All-time flashcards studied"
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
      </section>

      {/* 7-Day Activity & Recall Ratings */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* 7-Day Review Bar Chart */}
        <Card className="lg:col-span-2">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-accent" />
              <h2 className="text-sm font-semibold text-ink">
                Last 7 Days Revision Activity
              </h2>
            </div>
            <span className="text-xs text-ink-muted">Cards reviewed / day</span>
          </div>

          <div className="grid h-44 grid-cols-7 items-end gap-2 sm:gap-4 pt-4">
            {last7Days.map((day) => {
              const heightPct =
                day.count > 0
                  ? Math.max(12, Math.round((day.count / maxDayCount) * 100))
                  : 4

              return (
                <div
                  key={day.key}
                  className="flex h-full flex-col items-center justify-end gap-2"
                >
                  <span className="text-[11px] font-medium text-ink-muted">
                    {day.count > 0 ? day.count : ''}
                  </span>
                  <div className="flex w-full flex-1 items-end justify-center">
                    <div
                      className={`w-full max-w-10 rounded-t-lg transition-all ${
                        day.count > 0 ? 'bg-accent' : 'bg-paper border border-line'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-xs text-ink-muted">{day.label}</span>
                </div>
              )
            })}
          </div>
        </Card>

        {/* Recall Rating Breakdown */}
        <Card>
          <div className="mb-4 flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-ink-muted" />
            <h2 className="text-sm font-semibold text-ink">
              Recall Rating Breakdown
            </h2>
          </div>

          {totalRatings === 0 ? (
            <p className="rounded-xl border border-dashed border-line bg-paper/60 px-4 py-10 text-center text-xs text-ink-muted">
              Complete flashcard reviews in Revision to see your accuracy split.
            </p>
          ) : (
            <div className="space-y-3.5">
              {[
                { key: 'easy', label: 'Easy', color: 'bg-sky-500' },
                { key: 'good', label: 'Good', color: 'bg-emerald-500' },
                { key: 'hard', label: 'Hard', color: 'bg-amber-500' },
                { key: 'again', label: 'Again', color: 'bg-rose-500' },
              ].map((row) => {
                const count = ratingCounts[row.key]
                const pct = Math.round((count / totalRatings) * 100)
                return (
                  <div key={row.key}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-ink">{row.label}</span>
                      <span className="text-ink-muted">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-paper">
                      <div
                        className={`h-full rounded-full ${row.color}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </Card>
      </section>

      {/* JLPT Categorisation Breakdown */}
      <Card>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-ink">
              JLPT Level Categorisation (N5 – N1)
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Entries tagged by JLPT level across Vocabulary, Kanji, Sentences,
              and Grammar.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {jlptBreakdown.map((row) => {
            const widthPct =
              row.total > 0
                ? Math.max(4, Math.round((row.total / maxJlptTotal) * 100))
                : 0

            return (
              <div key={row.level} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <Badge tone="accent">{row.level}</Badge>
                    <span className="text-ink-muted">
                      {row.vocabulary} vocab • {row.kanji} kanji •{' '}
                      {row.sentences} sentences • {row.grammar} grammar
                    </span>
                  </div>
                  <span className="font-medium text-ink">
                    {row.total} total
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-paper">
                  <div
                    className="h-full rounded-full bg-accent/85 transition-all"
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </Card>
    </div>
  )
}

export default StatisticsPage