import { NavLink } from 'react-router-dom'
import {
  BookOpen,
  LayoutDashboard,
  BookText,
  Languages,
  MessageSquareQuote,
  FileText,
  RotateCw,
  BarChart3,
  Settings,
  LogOut,
  Search,
  X,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

const PRIMARY_NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
]

const NOTEBOOK_NAV = [
  { to: '/vocabulary', label: 'Vocabulary', icon: BookText },
  { to: '/kanji', label: 'Kanji', icon: Languages },
  { to: '/sentences', label: 'Sentences', icon: MessageSquareQuote },
  { to: '/grammar', label: 'Grammar', icon: FileText },
]

const PRACTICE_NAV = [
  { to: '/revision', label: 'Revision', icon: RotateCw },
  { to: '/statistics', label: 'Statistics', icon: BarChart3 },
]

function SidebarLink({ item, onClick }) {
  const Icon = item.icon

  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onClick}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
          isActive
            ? 'bg-accent-soft text-accent'
            : 'text-ink-muted hover:bg-paper hover:text-ink'
        }`
      }
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span>{item.label}</span>
    </NavLink>
  )
}

function Sidebar({ isOpen, onClose, onOpenSearch }) {
  const { user, signOut } = useAuth()

  async function handleSignOut() {
    onClose()
    await signOut()
  }

  function handleSearchClick() {
    onClose()
    onOpenSearch()
  }

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-line bg-surface transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between border-b border-line px-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent">
            <BookOpen className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <p className="text-sm font-semibold text-ink">Nihongo Notebook</p>
            <p className="font-jp text-[11px] text-ink-muted">日本語ノート</p>
          </div>
        </div>

        {/* Close button (only visible on mobile/tablet) */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation menu"
          className="rounded-lg p-1.5 text-ink-muted hover:bg-paper hover:text-ink lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Global Search trigger button */}
      <div className="px-3 pt-4">
        <button
          type="button"
          onClick={handleSearchClick}
          className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-line bg-paper px-3 py-2 text-xs text-ink-muted transition-colors hover:border-ink-muted/40 hover:text-ink"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5" />
            Search notebook...
          </span>
          <kbd className="rounded border border-line bg-surface px-1.5 py-0.5 text-[10px] font-medium text-ink-muted">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Navigation groups */}
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
        <div className="space-y-1">
          {PRIMARY_NAV.map((item) => (
            <SidebarLink key={item.to} item={item} onClick={onClose} />
          ))}
        </div>

        <div>
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Notebook
          </p>
          <div className="space-y-1">
            {NOTEBOOK_NAV.map((item) => (
              <SidebarLink key={item.to} item={item} onClick={onClose} />
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Practice
          </p>
          <div className="space-y-1">
            {PRACTICE_NAV.map((item) => (
              <SidebarLink key={item.to} item={item} onClick={onClose} />
            ))}
          </div>
        </div>
      </nav>

      {/* Bottom Settings & Account footer */}
      <div className="space-y-1 border-t border-line p-3">
        <SidebarLink
          item={{ to: '/settings', label: 'Settings', icon: Settings }}
          onClick={onClose}
        />

        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-paper hover:text-ink"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Sign Out</span>
        </button>

        {user?.email && (
          <p
            title={user.email}
            className="truncate px-3 pt-1 text-[11px] text-ink-muted"
          >
            {user.email}
          </p>
        )}
      </div>
    </aside>
  )
}

export default Sidebar