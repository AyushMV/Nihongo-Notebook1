// Returns a custom stroke-order image URL if provided, otherwise builds
// the standard KanjiVG SVG URL from the character's 5-digit hex Unicode code.
export function getStrokeOrderUrl(character, customUrl = '') {
  if (customUrl?.trim()) {
    return customUrl.trim()
  }

  const trimmed = character?.trim()
  if (!trimmed) return null

  const codePoint = trimmed.codePointAt(0)
  if (!codePoint) return null

  const hex = codePoint.toString(16).toLowerCase().padStart(5, '0')
  return `https://cdn.jsdelivr.net/gh/KanjiVG/kanjivg@master/kanji/${hex}.svg`
}