import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, Plus, X } from 'lucide-react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'

// Validation rules using Zod (Japanese word, Hiragana, and English meaning are required; Kanji is optional)
const vocabularySchema = z.object({
  japanese_word: z.string().trim().min(1, 'Japanese word is required'),
  hiragana: z.string().trim().min(1, 'Hiragana reading is required'),
  primary_meaning: z.string().trim().min(1, 'English meaning is required'),
  kanji: z.string().trim().optional(),
  romaji: z.string().trim().optional(),
  marathi_meaning: z.string().trim().optional(),
  word_type: z.enum([
    'noun',
    'verb',
    'i-adjective',
    'na-adjective',
    'adverb',
    'particle',
    'expression',
    'other',
  ]),
  jlpt_level: z.enum(['', 'N5', 'N4', 'N3', 'N2', 'N1']),
  status: z.enum(['learning', 'learned', 'difficult']),
  example_sentence: z.string().trim().optional(),
  example_translation: z.string().trim().optional(),
  tags_input: z.string().trim().optional(),
  notes: z.string().trim().optional(),
})

const WORD_TYPES = [
  { value: 'noun', label: 'Noun' },
  { value: 'verb', label: 'Verb' },
  { value: 'i-adjective', label: 'i-Adjective' },
  { value: 'na-adjective', label: 'na-Adjective' },
  { value: 'adverb', label: 'Adverb' },
  { value: 'particle', label: 'Particle' },
  { value: 'expression', label: 'Expression' },
  { value: 'other', label: 'Other' },
]

const INPUT_CLASS =
  'w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-accent focus:bg-surface'
const LABEL_CLASS = 'mb-1 block text-xs font-medium text-ink'

function VocabularyFormContent({ initialData, onSave, onClose }) {
  const isEditing = Boolean(initialData)
  const [extraMeanings, setExtraMeanings] = useState(() =>
    (initialData?.vocabulary_meanings || []).map((item) => ({
      meaning: item.meaning,
      language: item.language || 'en',
    }))
  )
  const [submitError, setSubmitError] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(vocabularySchema),
    defaultValues: {
      japanese_word: initialData?.japanese_word || '',
      hiragana: initialData?.hiragana || '',
      primary_meaning: initialData?.primary_meaning || '',
      kanji: initialData?.kanji || '',
      romaji: initialData?.romaji || '',
      marathi_meaning: initialData?.marathi_meaning || '',
      word_type: initialData?.word_type || 'noun',
      jlpt_level: initialData?.jlpt_level || '',
      status: initialData?.status || 'learning',
      example_sentence: initialData?.example_sentence || '',
      example_translation: initialData?.example_translation || '',
      tags_input: (initialData?.tags || []).join(', '),
      notes: initialData?.notes || '',
    },
  })

  function addExtraMeaning() {
    setExtraMeanings((prev) => [...prev, { meaning: '', language: 'en' }])
  }

  function updateExtraMeaning(index, field, value) {
    setExtraMeanings((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    )
  }

  function removeExtraMeaning(index) {
    setExtraMeanings((prev) => prev.filter((_, i) => i !== index))
  }

  async function onSubmit(values) {
    setSubmitError('')

    const tags = (values.tags_input || '')
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean)

    try {
      await onSave({
        ...values,
        tags,
        additional_meanings: extraMeanings,
      })
      onClose()
    } catch (err) {
      setSubmitError(err.message || 'Could not save vocabulary word.')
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
        {/* Core Required Fields */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={LABEL_CLASS}>
              Japanese Word <span className="text-accent">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. 食べる or ありがとう"
              className={`${INPUT_CLASS} font-jp`}
              {...register('japanese_word')}
            />
            {errors.japanese_word && (
              <p className="mt-1 text-xs text-red-600">
                {errors.japanese_word.message}
              </p>
            )}
          </div>

          <div>
            <label className={LABEL_CLASS}>
              Hiragana <span className="text-accent">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. たべる"
              className={`${INPUT_CLASS} font-jp`}
              {...register('hiragana')}
            />
            {errors.hiragana && (
              <p className="mt-1 text-xs text-red-600">
                {errors.hiragana.message}
              </p>
            )}
          </div>
        </div>

        {/* Primary English Meaning & Marathi Meaning */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={LABEL_CLASS}>
              English Meaning <span className="text-accent">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. to eat"
              className={INPUT_CLASS}
              {...register('primary_meaning')}
            />
            {errors.primary_meaning && (
              <p className="mt-1 text-xs text-red-600">
                {errors.primary_meaning.message}
              </p>
            )}
          </div>

          <div>
            <label className={LABEL_CLASS}>Marathi Meaning (optional)</label>
            <input
              type="text"
              placeholder="e.g. खाणे"
              className={INPUT_CLASS}
              {...register('marathi_meaning')}
            />
          </div>
        </div>

        {/* Multiple Additional Meanings */}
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
              {extraMeanings.map((item, index) => (
                <div key={index} className="flex items-center gap-2">
                  <select
                    value={item.language}
                    onChange={(e) =>
                      updateExtraMeaning(index, 'language', e.target.value)
                    }
                    className="rounded-lg border border-line bg-surface px-2 py-1.5 text-xs text-ink outline-none focus:border-accent"
                  >
                    <option value="en">EN</option>
                    <option value="mr">MR</option>
                  </select>
                  <input
                    type="text"
                    value={item.meaning}
                    onChange={(e) =>
                      updateExtraMeaning(index, 'meaning', e.target.value)
                    }
                    placeholder="Another meaning..."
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

        {/* Optional Kanji & Romaji */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={LABEL_CLASS}>Kanji (optional)</label>
            <input
              type="text"
              placeholder="Leave blank if word has no Kanji"
              className={`${INPUT_CLASS} font-jp`}
              {...register('kanji')}
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>Romaji (optional)</label>
            <input
              type="text"
              placeholder="e.g. taberu"
              className={INPUT_CLASS}
              {...register('romaji')}
            />
          </div>
        </div>

        {/* Category, JLPT Level & Status */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className={LABEL_CLASS}>Word Type</label>
            <select className={INPUT_CLASS} {...register('word_type')}>
              {WORD_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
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

        {/* Example Sentence & Translation */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={LABEL_CLASS}>Example Sentence (optional)</label>
            <input
              type="text"
              placeholder="e.g. 朝ごはんを食べます。"
              className={`${INPUT_CLASS} font-jp`}
              {...register('example_sentence')}
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>
              Example Translation (optional)
            </label>
            <input
              type="text"
              placeholder="e.g. I eat breakfast."
              className={INPUT_CLASS}
              {...register('example_translation')}
            />
          </div>
        </div>

        {/* Tags & Personal Notes */}
        <div>
          <label className={LABEL_CLASS}>
            Tags (optional, separated by commas)
          </label>
          <input
            type="text"
            placeholder="e.g. food, daily, ru-verb"
            className={INPUT_CLASS}
            {...register('tags_input')}
          />
        </div>

        <div>
          <label className={LABEL_CLASS}>Personal Notes (optional)</label>
          <textarea
            rows={2}
            placeholder="Memory tips, nuances, or conjugation reminders..."
            className={INPUT_CLASS}
            {...register('notes')}
          />
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEditing ? 'Save Changes' : 'Add Word'}
          </Button>
        </div>
      </form>
    </>
  )
}

function VocabularyFormModal({ isOpen, onClose, onSave, initialData = null }) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Edit Vocabulary Word' : 'Add New Vocabulary'}
      subtitle="Only Japanese word, Hiragana, and English meaning are required. Kanji is optional."
    >
      {isOpen && (
        <VocabularyFormContent
          key={initialData?.id || 'new'}
          initialData={initialData}
          onSave={onSave}
          onClose={onClose}
        />
      )}
    </Modal>
  )
}

export default VocabularyFormModal