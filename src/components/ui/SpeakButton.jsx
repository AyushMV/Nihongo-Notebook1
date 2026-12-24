import { useEffect, useRef, useState } from 'react'
import { Volume2 } from 'lucide-react'
import {
  isSpeechSupported,
  speakJapanese,
  stopSpeaking,
} from '../../utils/speech'

// Reusable Japanese pronunciation button with optional Slow (0.65x) playback
function SpeakButton({
  text,
  showSlow = false,
  size = 'md',
  label = 'Listen to pronunciation',
}) {
  const [activeMode, setActiveMode] = useState(null) // null | 'normal' | 'slow'
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  if (!text?.trim() || !isSpeechSupported()) {
    return null
  }

  function handleSpeak(e, mode) {
    // Prevent clicking the speaker button from triggering parent card clicks
    e.stopPropagation()

    // Clicking the currently active button stops playback
    if (activeMode === mode) {
      stopSpeaking()
      setActiveMode(null)
      return
    }

    const rate = mode === 'slow' ? 0.65 : 0.95

    speakJapanese(text, {
      rate,
      onStart: () => {
        if (mountedRef.current) setActiveMode(mode)
      },
      onEnd: () => {
        if (mountedRef.current) setActiveMode(null)
      },
      onError: () => {
        if (mountedRef.current) setActiveMode(null)
      },
    })
  }

  const iconSize = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'
  const padSize = size === 'sm' ? 'p-1' : 'p-1.5'

  return (
    <span className="inline-flex items-center gap-1">
      {/* Normal speed pronunciation button */}
      <button
        type="button"
        onClick={(e) => handleSpeak(e, 'normal')}
        title={activeMode === 'normal' ? 'Stop audio' : label}
        aria-label={label}
        className={`inline-flex cursor-pointer items-center justify-center rounded-lg border transition-colors ${padSize} ${
          activeMode === 'normal'
            ? 'border-accent/30 bg-accent-soft text-accent'
            : 'border-line bg-paper text-ink-muted hover:border-ink-muted/40 hover:text-ink'
        }`}
      >
        <Volume2 className={iconSize} />
      </button>

      {/* Optional Slow speed (0.65x) button for careful listening */}
      {showSlow && (
        <button
          type="button"
          onClick={(e) => handleSpeak(e, 'slow')}
          title={activeMode === 'slow' ? 'Stop audio' : 'Listen slowly (0.65x)'}
          aria-label="Listen slowly"
          className={`inline-flex cursor-pointer items-center justify-center rounded-lg border px-1.5 py-1 text-[11px] font-medium transition-colors ${
            activeMode === 'slow'
              ? 'border-accent/30 bg-accent-soft text-accent'
              : 'border-line bg-paper text-ink-muted hover:border-ink-muted/40 hover:text-ink'
          }`}
        >
          0.65×
        </button>
      )}
    </span>
  )
}

export default SpeakButton