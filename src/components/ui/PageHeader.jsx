// Consistent top header displayed at the start of every module page
function PageHeader({ japaneseTitle, title, description, action }) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {japaneseTitle && (
          <p className="font-jp text-xs font-medium tracking-wider text-accent">
            {japaneseTitle}
          </p>
        )}
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
          {title}
        </h1>
        {description && (
          <p className="mt-1 text-sm text-ink-muted">{description}</p>
        )}
      </div>

      {/* Optional right-side button or badge (e.g., "+ Add Word") */}
      {action && <div className="shrink-0">{action}</div>}
    </header>
  )
}

export default PageHeader