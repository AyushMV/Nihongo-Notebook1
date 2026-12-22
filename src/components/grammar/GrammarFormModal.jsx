import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, Plus, X } from 'lucide-react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'

const grammarSchema = z.object({
  pattern: z.string().trim().min(1, 'Grammar pattern is required'),
  meaning: z.string().trim().min(1, 'Meaning is required'),
  structure: z.string().trim().optional(),
  explanation: z.string().trim().optional(),
  related_grammar: z.string().trim().optional(),
  jlpt_level: z.enum(['', 'N5', 'N4', 'N3', 'N2', 'N1']),
  status: z.enum(['learning', 'learned', 'difficult']),
  notes: z.string().trim().optional(),
})

const INPUT_CLASS =
  'w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-accent focus:bg-surface'
const LABEL_CLASS = 'mb-1 block text-xs font-medium text-ink'

// Reusable dynamic list for Positive, Negative, and Past example pairs
function ExampleListEditor({ label, examples, onChange, jpPlaceholder, enPlaceholder }) {
  function addRow() {
    onChange([...examples, { jp: '', en: '' }])
  }

  function updateRow(index, field, value) {
    onChange(
      examples.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    )
  }

  function removeRow(index) {
    onChange(examples.filter((_, i) => i !== index))
  }

  return (
    <div className="rounded-xl border border-line bg-paper/60 p-3.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-ink">{label}</span>
        <button
          type="button"
          onClick={addRow}
          className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-accent hover:underline"
        >
          <Plus className="h-3.5 w-3.5" /> Add example
        </button>
      </div>

      {examples.length > 0 && (
        <div className="mt-2.5 space-y-2">
          {examples.map((item, index) => (
            <div
              key={index}
              className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-center"
            >
              <input
                type="text"
                value={item.jp}
                onChange={(e) => updateRow(index, 'jp', e.target.value)}
                placeholder={jpPlaceholder}
                className="sm:col-span-6 font-jp rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs text-ink outline-none focus:border-accent"
              />
              <div className="sm:col-span-6 flex items-center gap-1.5">
                <input
                  type="text"
                  value={item.en}
                  onChange={(e) => updateRow(index, 'en', e.target.value)}
                  placeholder={enPlaceholder}
                  className="w-full rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs text-ink outline-none focus:border-accent"
                />
                <button
                  type="button"
                  onClick={() => removeRow(index)}
                  aria-label="Remove example"
                  className="cursor-pointer rounded p-1 text-ink-muted hover:text-red-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function GrammarFormContent({ initialData, onSave, onClose }) {
  const isEditing = Boolean(initialData)
  const [submitError, setSubmitError] = useState('')

  const [positiveExamples, setPositiveExamples] = useState(() =>
    initialData?.positive_examples?.length
      ? initialData.positive_examples
      : [{ jp: '', en: '' }]
  )
  const [negativeExamples, setNegativeExamples] = useState(
    () => initialData?.negative_examples || []
  )
  const [pastExamples, setPastExamples] = useState(
    () => initialData?.past_examples || []
  )

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(grammarSchema),
    defaultValues: {
      pattern: initialData?.pattern || '',
      meaning: initialData?.meaning || '',
      structure: initialData?.structure || '',
      explanation: initialData?.explanation || '',
      related_grammar: initialData?.related_grammar || '',
      jlpt_level: initialData?.jlpt_level || '',
      status: initialData?.status || 'learning',
      notes: initialData?.notes || '',
    },
  })

  async function onSubmit(values) {
    setSubmitError('')
    try {
      await onSave({
        ...values,
        positive_examples: positiveExamples,
        negative_examples: negativeExamples,
        past_examples: pastExamples,
      })
      onClose()
    } catch (err) {
      setSubmitError(err.message || 'Could not save grammar pattern.')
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
        {/* Pattern & Meaning */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={LABEL_CLASS}>
              Grammar Pattern <span className="text-accent">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. 〜ています"
              className={`${INPUT_CLASS} font-jp`}
              {...register('pattern')}
            />
            {errors.pattern && (
              <p className="mt-1 text-xs text-red-600">
                {errors.pattern.message}
              </p>
            )}
          </div>

          <div>
            <label className={LABEL_CLASS}>
              Meaning <span className="text-accent">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. is doing (ongoing action or state)"
              className={INPUT_CLASS}
              {...register('meaning')}
            />
            {errors.meaning && (
              <p className="mt-1 text-xs text-red-600">
                {errors.meaning.message}
              </p>
            )}
          </div>
        </div>

        {/* Sentence Structure, JLPT & Status */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <label className={LABEL_CLASS}>Sentence Structure (optional)</label>
            <input
              type="text"
              placeholder="e.g. Verb (て-form) + います"
              className={`${INPUT_CLASS} font-jp`}
              {...register('structure')}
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

        {/* Explanation */}
        <div>
          <label className={LABEL_CLASS}>Explanation (optional)</label>
          <textarea
            rows={2}
            placeholder="Explain when and how this grammar pattern is used..."
            className={INPUT_CLASS}
            {...register('explanation')}
          />
        </div>

        {/* Positive, Negative & Past Examples */}
        <ExampleListEditor
          label="Positive Examples"
          examples={positiveExamples}
          onChange={setPositiveExamples}
          jpPlaceholder="Japanese (e.g. 今、食べています。)"
          enPlaceholder="English (e.g. I am eating now.)"
        />

        <ExampleListEditor
          label="Negative Examples"
          examples={negativeExamples}
          onChange={setNegativeExamples}
          jpPlaceholder="Japanese (e.g. 今、食べていません。)"
          enPlaceholder="English (e.g. I am not eating now.)"
        />

        <ExampleListEditor
          label="Past Examples"
          examples={pastExamples}
          onChange={setPastExamples}
          jpPlaceholder="Japanese (e.g. さっき、食べていました。)"
          enPlaceholder="English (e.g. I was eating earlier.)"
        />

        {/* Related Grammar & Personal Notes */}
        <div>
          <label className={LABEL_CLASS}>Related Grammar (optional)</label>
          <input
            type="text"
            placeholder="e.g. 〜てあります, 〜ておきます"
            className={`${INPUT_CLASS} font-jp`}
            {...register('related_grammar')}
          />
        </div>

        <div>
          <label className={LABEL_CLASS}>Personal Notes (optional)</label>
          <textarea
            rows={2}
            placeholder="Common mistakes, polite vs casual differences, or study tips..."
            className={INPUT_CLASS}
            {...register('notes')}
          />
        </div>

        {/* Footer Buttons */}
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEditing ? 'Save Changes' : 'Add Grammar'}
          </Button>
        </div>
      </form>
    </>
  )
}

function GrammarFormModal({ isOpen, onClose, onSave, initialData = null }) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Edit Grammar Pattern' : 'Add Grammar Pattern'}
      subtitle="Document Japanese grammar rules with structures and positive, negative, and past examples."
    >
      {isOpen && (
        <GrammarFormContent
          key={initialData?.id || 'new'}
          initialData={initialData}
          onSave={onSave}
          onClose={onClose}
        />
      )}
    </Modal>
  )
}

export default GrammarFormModal