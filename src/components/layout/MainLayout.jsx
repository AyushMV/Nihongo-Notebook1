import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { BookOpen, Menu, Search } from 'lucide-react'
import Sidebar from './Sidebar'
import GlobalSearchModal from '../search/GlobalSearchModal'

function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  // Global Ctrl+K (or Cmd+K on Mac) shortcut to open Global Search anywhere
  useEffect(() => {
    function handleKeyDown(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen((prev) => !prev)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <div className="flex min-h-screen bg-paper">
      {/* Dark backdrop behind the sidebar on mobile/tablet */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/25 lg:hidden"
        />
      )}

      {/* Left Sidebar */}
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onOpenSearch={() => setSearchOpen(true)}
      />

      {/* Right Column: Mobile Header + Active Page Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar shown only on mobile & tablet screens */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-surface px-4 lg:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-1.5 text-ink-muted hover:bg-paper hover:text-ink"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-accent" />
              <span className="text-sm font-semibold text-ink">
                Nihongo Notebook
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search notebook"
            className="rounded-lg p-1.5 text-ink-muted hover:bg-paper hover:text-ink"
          >
            <Search className="h-5 w-5" />
          </button>
        </header>

        {/* Main module area */}
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          <Outlet />
        </main>
      </div>

      {/* Global Search Modal */}
      <GlobalSearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
      />
    </div>
  )
}

export default MainLayout