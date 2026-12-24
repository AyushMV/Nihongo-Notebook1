// Bulletproof wrapper around the browser's built-in Web Speech API for Japanese (ja-JP)

// Keeping a reference prevents Chrome from garbage-collecting an active utterance
let activeUtterance = null
let cachedVoices = []

export function isSpeechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

// Preload voices as soon as the browser makes them available
if (isSpeechSupported()) {
  cachedVoices = window.speechSynthesis.getVoices()
  window.speechSynthesis.onvoiceschanged = () => {
    cachedVoices = window.speechSynthesis.getVoices()
  }
}

export function getJapaneseVoices() {
  if (!isSpeechSupported()) return []
  const voices =
    cachedVoices.length > 0 ? cachedVoices : window.speechSynthesis.getVoices()
  return voices.filter((voice) => voice.lang?.toLowerCase().startsWith('ja'))
}

function pickBestJapaneseVoice() {
  const jaVoices = getJapaneseVoices()
  if (jaVoices.length === 0) return null

  const preferredKeywords = ['Nanami', 'Haruka', 'Google', 'Kyoko', 'O-Ren']
  for (const keyword of preferredKeywords) {
    const match = jaVoices.find((v) =>
      v.name.toLowerCase().includes(keyword.toLowerCase())
    )
    if (match) return match
  }

  return jaVoices[0]
}

export function stopSpeaking() {
  if (!isSpeechSupported()) return
  if (activeUtterance) {
    activeUtterance.onend = null
    activeUtterance.onerror = null
    activeUtterance = null
  }
  window.speechSynthesis.cancel()
}

// Speak Japanese text aloud (rate: 0.95 = natural speed, 0.65 = slow learner speed)
export function speakJapanese(
  text,
  { rate = 0.95, onStart, onEnd, onError } = {}
) {
  if (!isSpeechSupported() || !text?.trim()) {
    onError?.('Speech synthesis is not supported in this browser.')
    return
  }

  const synth = window.speechSynthesis
  const wasBusy = synth.speaking || synth.pending

  if (wasBusy) {
    synth.cancel()
  }

  const startPlayback = () => {
    // Fix Chrome bug where speechSynthesis gets silently stuck in a paused state
    if (synth.paused) {
      synth.resume()
    }

    const utterance = new SpeechSynthesisUtterance(text.trim())
    utterance.lang = 'ja-JP'
    utterance.rate = rate
    utterance.pitch = 1

    const voice = pickBestJapaneseVoice()
    if (voice) {
      utterance.voice = voice
    }

    utterance.onstart = () => onStart?.()
    utterance.onend = () => {
      activeUtterance = null
      onEnd?.()
    }
    utterance.onerror = () => {
      activeUtterance = null
      onError?.()
    }

    activeUtterance = utterance
    synth.speak(utterance)
  }

  // Wait 50ms after cancel() so Chrome on Windows never silently drops the next utterance
  if (wasBusy) {
    setTimeout(startPlayback, 50)
  } else {
    startPlayback()
  }
}