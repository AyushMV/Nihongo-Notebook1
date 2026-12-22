import { Link } from 'react-router-dom'

// Reusable summary number card used on the Dashboard & Statistics pages
function StatCard({ label, value, subtitle, icon, to }) {
  const content = (
    <div className="rounded-2xl border border-line bg-surface p-5 shadow-xs transition-colors hover:border-ink-muted/40">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-ink-muted">{label}</p>
        {icon && (
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-paper text-ink-muted">
            {icon}
          </div>
        )}
      </div>

      <p className="mt-3 text-2xl font-semibold tracking-tight text-ink">
        {value}
      </p>

      {subtitle && <p className="mt-1 text-xs text-ink-muted">{subtitle}</p>}
    </div>
  )

  // If a "to" route is provided, clicking the card navigates there
  return to ? <Link to={to}>{content}</Link> : content
}

export default StatCard