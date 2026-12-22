import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link2, Loader2, Plus, X } from 'lucide-react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'

const kanjiSchema = z.object({
  character: z.string().trim().min(1, 'Kanji character is required'),
  primary_meaning: z.string().trim().min(1, 'Primary meaning is required'),
  stroke_count: z.string().trim().optional(),
  radical: z.string().trim().optional(),
  jlpt_level: z.enum(['', 'N5', 'N4', 'N3', 'N2', 'N1']),
  status: z.enum(['learning', 'learned', 'difficult']),
  example_sentences: z.string().trim().optional(),
  stroke_order_url: z.string().trim().optional(),
  notes: z.string().trim().optional(),
})

const INPUT_CLASS =
  'w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-accent focus:bg-surface'
const LABEL_CLASS = 'mb-1 block text-xs font-medium text-ink'

function KanjiFormContent({
  initialData,
  vocabularyList,
  onSave,
  onClose,
}) {
  const isEditing = Boolean(initialData)
  const [submitError, setSubmitError] = useState('')

  // Dynamic additional meanings
  const [extraMeanings, setExtraMeanings] = useState(() =>
    (initialData?.kanji_meanings || []).map((m) => m.meaning)
  )

  // Dynamic Onyomi / Kunyomi readings (with Hiragana + Romaji)
  const [readings, setReadings] = useState(() => {
    if (initialData?.kanji_readings?.length) {
      return initialData.kanji_readings.map((r) => ({
        reading_type: r.reading_type,
        reading: r.reading,
        hiragana: r.hiragana || '',
        romaji: r.romaji || '',
      }))
    }
    return [{ reading_type: 'onyomi', reading: '', hiragana: '', romaji: '' }]
  })

  // Selected linked vocabulary IDs (Many-to-Many)
  const [selectedVocabIds, setSelectedVocabIds] = useState(() =>
    (initialData?.vocabulary_kanji || []).map((link) => link.vocabulary_id)
  )

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(kanjiSchema),
    defaultValues: {
      character: initialData?.character || '',
      primary_meaning: initialData?.primary_meaning || '',
      stroke_count: initialData?.stroke_count
        ? String(initialData.stroke_count)
        : '',
      radical: initialData?.radical || '',
      jlpt_level: initialData?.jlpt_level || '',
      status: initialData?.status || 'learning',
      example_sentences: initialData?.example_sentences || '',
      stroke_order_url: initialData?.stroke_order_url || '',
      notes: initialData?.notes || '',
    },
  })

  function addExtraMeaning() {
    setExtraMeanings((prev) => [...prev, ''])
  }

  function updateExtraMeaning(index, value) {
    setExtraMeanings((prev) =>
      prev.map((item, i) => (i === index ? value : item))
    )
  }

  function removeExtraMeaning(index) {
    setExtraMeanings((prev) => prev.filter((_, i) => i !== index))
  }

  function addReading(defaultType = 'kunyomi') {
    setReadings((prev) => [
      ...prev,
      { reading_type: defaultType, reading: '', hiragana: '', romaji: '' },
    ])
  }

  function updateReading(index, field, value) {
    setReadings((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    )
  }

  function removeReading(index) {
    setReadings((prev) => prev.filter((_, i) => i !== index))
  }

  function toggleVocabulary(vocabId) {
    setSelectedVocabIds((prev) =>
      prev.includes(vocabId)
        ? prev.filter((id) => id !== vocabId)
        : [...prev, vocabId]
    )
  }

  async function onSubmit(values) {
    setSubmitError('')

    try {
      await onSave({
        ...values,
        additional_meanings: extraMeanings,
        readings,
        vocabulary_ids: selectedVocabIds,
      })
      onClose()
    } catch (err) {
      setSubmitError(err.message || 'Could not save Kanji.')
    }
  }

  return (
    <>
      {submitError && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
          {submitError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Kanji Character & Primary Meaning */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className={LABEL_CLASS}>
              Kanji Character <span className="text-accent">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. 食"
              className={`${INPUT_CLASS} font-jp text-lg`}
              {...register('character')}
            />
            {errors.character && (
              <p className="mt-1 text-xs text-red-600">
                {errors.character.message}
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label className={LABEL_CLASS}>
              Primary Meaning <span className="text-accent">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. eat, food"
              className={INPUT_CLASS}
              {...register('primary_meaning')}
            />
            {errors.primary_meaning && (
              <p className="mt-1 text-xs text-red-600">
                {errors.primary_meaning.message}
              </p>
            )}
          </div>
        </div>

        {/* Additional Meanings */}
        <div className="rounded-xl border border-line bg-paper/60 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink">
              Additional Meanings (optional)
            </span>
            <button
              type="button"
              onClick={addExtraMeaning}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-accent hover:underline"
            >
              <Plus className="h-3.5 w-3.5" /> Add meaning
            </button>
          </div>

          {extraMeanings.length > 0 && (
            <div className="mt-2.5 space-y-2">
              {extraMeanings.map((meaning, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={meaning}
                    onChange={(e) => updateExtraMeaning(index, e.target.value)}
                    placeholder="e.g. meal"
                    className="flex-1 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm text-ink outline-none focus:border-accent"
                  />
                  <button
                    type="button"
                    onClick={() => removeExtraMeaning(index)}
                    aria-label="Remove meaning"
                    className="cursor-pointer rounded-lg p-1.5 text-ink-muted hover:bg-surface hover:text-red-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Onyomi & Kunyomi Readings */}
        <div className="rounded-xl border border-line bg-paper/60 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-ink">
              Onyomi & Kunyomi Readings
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => addReading('onyomi')}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-accent hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Onyomi
              </button>
              <button
                type="button"
                onClick={() => addReading('kunyomi')}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-accent hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Kunyomi
              </button>
            </div>
          </div>

          <div className="mt-2.5 space-y-2">
            {readings.map((row, index) => (
              <div
                key={index}
                className="grid grid-cols-1 gap-2 rounded-lg border border-line bg-surface p-2.5 sm:grid-cols-12"
              >
                <select
                  value={row.reading_type}
                  onChange={(e) =>
                    updateReading(index, 'reading_type', e.target.value)
                  }
                  className="sm:col-span-3 rounded-md border border-line bg-paper px-2 py-1.5 text-xs text-ink outline-none focus:border-accent"
                >
                  <option value="onyomi">Onyomi</option>
                  <option value="kunyomi">Kunyomi</option>
                </select>
                <input
                  type="text"
                  value={row.reading}
                  onChange={(e) =>
                    updateReading(index, 'reading', e.target.value)
                  }
                  placeholder="Reading (e.g. ショク / た.べる)"
                  className="sm:col-span-3 font-jp rounded-md border border-line bg-paper px-2.5 py-1.5 text-xs text-ink outline-none focus:border-accent"
                />
                <input
                  type="text"
                  value={row.hiragana}
                  onChange={(e) =>
                    updateReading(index, 'hiragana', e.target.value)
                  }
                  placeholder="Hiragana (しょく)"
                  className="sm:col-span-3 font-jp rounded-md border border-line bg-paper px-2.5 py-1.5 text-xs text-ink outline-none focus:border-accent"
                />
                <div className="sm:col-span-3 flex items-center gap-1">
                  <input
                    type="text"
                    value={row.romaji}
                    onChange={(e) =>
                      updateReading(index, 'romaji', e.target.value)
                    }
                    placeholder="Romaji (shoku)"
                    className="w-full rounded-md border border-line bg-paper px-2.5 py-1.5 text-xs text-ink outline-none focus:border-accent"
                  />
                  <button
                    type="button"
                    onClick={() => removeReading(index)}
                    aria-label="Remove reading"
                    className="cursor-pointer rounded p-1 text-ink-muted hover:text-red-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Stroke Count, Radical, JLPT & Status */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div>
            <label className={LABEL_CLASS}>Stroke Count</label>
            <input
              type="number"
              min="1"
              max="64"
              placeholder="e.g. 9"
              className={INPUT_CLASS}
              {...register('stroke_count')}
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>Radical</label>
            <input
              type="text"
              placeholder="e.g. 食 (eat)"
              className={`${INPUT_CLASS} font-jp`}
              {...register('radical')}
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>JLPT Level</label>
            <select className={INPUT_CLASS} {...register('jlpt_level')}>
              <option value="">None</option>
              <option value="N5">N5</option>
              <option value="N4">N4</option>
              <option value="N3">N3</option>
              <option value="N2">N2</option>
              <option value="N1">N1</option>
            </select>
          </div>

          <div>
            <label className={LABEL_CLASS}>Status</label>
            <select className={INPUT_CLASS} {...register('status')}>
              <option value="learning">Learning</option>
              <option value="learned">Learned</option>
              <option value="difficult">Difficult</option>
            </select>
          </div>
        </div>

        {/* Link Vocabulary Words (Many-to-Many) */}
        <div className="rounded-xl border border-line bg-paper/60 p-3.5">
          <div className="mb-2 flex items-center gap-1.5">
            <Link2 className="h-3.5 w-3.5 text-accent" />
            <span className="text-xs font-medium text-ink">
              Connect Vocabulary Words ({selectedVocabIds.length} selected)
            </span>
          </div>

          {vocabularyList.length === 0 ? (
            <p className="text-xs text-ink-muted">
              No vocabulary words saved yet. Add words in the Vocabulary tab to
              link them here.
            </p>
          ) : (
            <div className="flex max-h-32 flex-wrap gap-2 overflow-y-auto pt-1">
              {vocabularyList.map((word) => {
                const isSelected = selectedVocabIds.includes(word.id)
                return (
                  <button
                    key={word.id}
                    type="button"
                    onClick={() => toggleVocabulary(word.id)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs transition-colors ${
                      isSelected
                        ? 'border-accent bg-accent-soft text-accent font-medium'
                        : 'border-line bg-surface text-ink-muted hover:text-ink'
                    }`}
                  >
                    <span className="font-jp">{word.japanese_word}</span> (
                    {word.primary_meaning})
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Example Sentences & Notes */}
        <div>
          <label className={LABEL_CLASS}>Example Sentences (optional)</label>
          <textarea
            rows={2}
            placeholder="Write example sentences using this Kanji..."
            className={`${INPUT_CLASS} font-jp`}
            {...register('example_sentences')}
          />
        </div>

        <div>
          <label className={LABEL_CLASS}>Personal Notes / Mnemonic (optional)</label>
          <textarea
            rows={2}
            placeholder="Story or visual trick to remember this Kanji..."
            className={INPUT_CLASS}
            {...register('notes')}
          />
        </div>

        <div>
          <label className={LABEL_CLASS}>
            Custom Stroke Order Diagram URL (optional — auto-loaded by default)
          </label>
          <input
            type="url"
            placeholder="Leave blank to use automatic KanjiVG diagram"
            className={INPUT_CLASS}
            {...register('stroke_order_url')}
          />
        </div>

        {/* Footer Buttons */}
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEditing ? 'Save Changes' : 'Add Kanji'}
          </Button>
        </div>
      </form>
    </>
  )
}

function KanjiFormModal({
  isOpen,
  onClose,
  onSave,
  vocabularyList = [],
  initialData = null,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Edit Kanji' : 'Add New Kanji'}
      subtitle="Save Kanji meanings, multiple Onyomi/Kunyomi readings, and link related vocabulary."
    >
      {isOpen && (
        <KanjiFormContent
          key={initialData?.id || 'new'}
          initialData={initialData}
          vocabularyList={vocabularyList}
          onSave={onSave}
          onClose={onClose}
        />
      )}
    </Modal>
  )
}

export default KanjiFormModal