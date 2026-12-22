const VARIANT_STYLES = {
  primary: 'bg-accent text-white hover:bg-accent/90 border border-transparent',
  secondary: 'bg-surface text-ink border border-line hover:bg-paper',
  ghost:
    'bg-transparent text-ink-muted hover:bg-paper hover:text-ink border border-transparent',
  danger: 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100',
}

const SIZE_STYLES = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',
}

// Reusable button with consistent styles and variants (primary, secondary, ghost, danger)
function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  className = '',
  ...rest
}) {
  return (
    <button
      type={type}
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT_STYLES[variant]} ${SIZE_STYLES[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}

export default Button