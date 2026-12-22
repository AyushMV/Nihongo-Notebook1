import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  Loader2,
  LogOut,
  Save,
  User,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import {
  exportFullBackupJson,
  exportVocabularyCsv,
  getProfile,
  updateProfile,
} from '../services/settingsService'
import PageHeader from '../components/ui/PageHeader'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'

const INPUT_CLASS =
  'w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-accent focus:bg-surface'

function SettingsPage() {
  const { user, signOut } = useAuth()

  const [displayName, setDisplayName] = useState('')
  const [dailyGoal, setDailyGoal] = useState(20)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [exportingType, setExportingType] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    async function loadProfile() {
      try {
        setLoading(true)
        const profile = await getProfile(user.id)
        setDisplayName(profile?.display_name || '')
        setDailyGoal(profile?.daily_goal || 20)
      } catch (err) {
        setError(err.message || 'Could not load your profile settings.')
      } finally {
        setLoading(false)
      }
    }

    loadProfile()
  }, [user.id])

  async function handleSaveProfile(e) {
    e.preventDefault()
    setError('')
    setNotice('')
    setSaving(true)

    try {
      await updateProfile(user.id, {
        display_name: displayName,
        daily_goal: dailyGoal,
      })
      setNotice('Profile and study goal saved.')
    } catch (err) {
      setError(err.message || 'Could not save settings.')
    } finally {
      setSaving(false)
    }
  }

  async function handleJsonBackup() {
    setError('')
    setNotice('')
    setExportingType('json')

    try {
      const counts = await exportFullBackupJson(user.id)
      setNotice(
        `Full backup downloaded (${counts.vocabulary} vocab, ${counts.kanji} kanji, ${counts.sentences} sentences, ${counts.grammar} grammar).`
      )
    } catch (err) {
      setError(err.message || 'Failed to export backup.')
    } finally {
      setExportingType('')
    }
  }

  async function handleCsvExport() {
    setError('')
    setNotice('')
    setExportingType('csv')

    try {
      const count = await exportVocabularyCsv(user.id)
      setNotice(`Vocabulary CSV exported (${count} words).`)
    } catch (err) {
      setError(err.message || 'Failed to export vocabulary CSV.')
    } finally {
      setExportingType('')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        japaneseTitle="設定"
        title="Settings"
        description="Manage your study profile, daily revision target, and personal data backups."
      />

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16 text-sm text-ink-muted">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-accent" />
          Loading settings...
        </div>
      ) : (
        <div className="space-y-5">
          {/* Profile & Study Goal */}
          <Card>
            <div className="mb-4 flex items-center gap-2">
              <User className="h-4 w-4 text-accent" />
              <h2 className="text-sm font-semibold text-ink">
                Profile & Study Preferences
              </h2>
            </div>

            <form onSubmit={handleSaveProfile} className="max-w-lg space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink">
                  Account Email
                </label>
                <input
                  type="email"
                  value={user?.email || ''}
                  disabled
                  className="w-full rounded-lg border border-line bg-paper/60 px-3 py-2 text-sm text-ink-muted"
                />
              </div>

              <div>
                <label
                  htmlFor="displayName"
                  className="mb-1 block text-xs font-medium text-ink"
                >
                  Display Name
                </label>
                <input
                  id="displayName"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your name shown on the Dashboard"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label
                  htmlFor="dailyGoal"
                  className="mb-1 block text-xs font-medium text-ink"
                >
                  Daily Revision Goal (cards per day)
                </label>
                <input
                  id="dailyGoal"
                  type="number"
                  min={1}
                  max={500}
                  value={dailyGoal}
                  onChange={(e) => setDailyGoal(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Preferences
              </Button>
            </form>
          </Card>

          {/* Data Export & Full Backup */}
          <Card>
            <div className="mb-4 flex items-center gap-2">
              <Database className="h-4 w-4 text-accent" />
              <h2 className="text-sm font-semibold text-ink">
                Data Export & Backup
              </h2>
            </div>

            <p className="mb-5 text-sm text-ink-muted">
              Your Japanese notes always belong to you. Download a complete JSON
              backup of every module and revision record, or export your
              vocabulary as a spreadsheet.
            </p>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col justify-between rounded-xl border border-line bg-paper p-4">
                <div>
                  <p className="text-sm font-semibold text-ink">
                    Full Notebook Backup (JSON)
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    Includes Vocabulary, Kanji, Sentences, Grammar, links,
                    spaced-repetition schedules, and revision history.
                  </p>
                </div>
                <div className="mt-4">
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={Boolean(exportingType)}
                    onClick={handleJsonBackup}
                  >
                    {exportingType === 'json' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Download className="h-3.5 w-3.5" />
                    )}
                    Download JSON Backup
                  </Button>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-line bg-paper p-4">
                <div>
                  <p className="text-sm font-semibold text-ink">
                    Vocabulary Spreadsheet (CSV)
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    UTF-8 formatted for Microsoft Excel, Google Sheets, or Anki
                    with Japanese and Marathi support.
                  </p>
                </div>
                <div className="mt-4">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={Boolean(exportingType)}
                    onClick={handleCsvExport}
                  >
                    {exportingType === 'csv' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                    )}
                    Export Vocabulary CSV
                  </Button>
                </div>
              </div>
            </div>
          </Card>

          {/* Account Session */}
          <Card className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-sm font-semibold text-ink">Account Session</h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Signed in as {user?.email}
              </p>
            </div>
            <Button variant="secondary" onClick={signOut}>
              <LogOut className="h-4 w-4" />
              Sign Out
            </Button>
          </Card>
        </div>
      )}
    </div>
  )
}

export default SettingsPage