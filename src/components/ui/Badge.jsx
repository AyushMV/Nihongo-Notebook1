const TONE_STYLES = {
  neutral: 'bg-paper text-ink-muted border-line',
  accent: 'bg-accent-soft text-accent border-accent/20',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  danger: 'bg-rose-50 text-rose-700 border-rose-200',
}

// Small label pill used for JLPT levels (N5–N1), Learning statuses, and word categories
function Badge({ children, tone = 'neutral', className = '' }) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${TONE_STYLES[tone]} ${className}`}
    >
      {children}
    </span>
  )
}

export default Badge