import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link2, Loader2 } from 'lucide-react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'

const sentenceSchema = z.object({
  japanese_sentence: z.string().trim().min(1, 'Japanese sentence is required'),
  hiragana: z.string().trim().optional(),
  romaji: z.string().trim().optional(),
  english_translation: z
    .string()
    .trim()
    .min(1, 'English translation is required'),
  marathi_translation: z.string().trim().optional(),
  grammar_explanation: z.string().trim().optional(),
  notes: z.string().trim().optional(),
  difficulty_level: z.enum(['beginner', 'intermediate', 'advanced']),
  jlpt_level: z.enum(['', 'N5', 'N4', 'N3', 'N2', 'N1']),
  status: z.enum(['learning', 'learned', 'difficult']),
})

const INPUT_CLASS =
  'w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-accent focus:bg-surface'
const LABEL_CLASS = 'mb-1 block text-xs font-medium text-ink'

function SentenceFormContent({
  initialData,
  vocabularyList,
  grammarList,
  onSave,
  onClose,
}) {
  const isEditing = Boolean(initialData)
  const [submitError, setSubmitError] = useState('')

  const [selectedVocabIds, setSelectedVocabIds] = useState(() =>
    (initialData?.sentence_vocabulary || []).map((link) => link.vocabulary_id)
  )

  const [selectedGrammarIds, setSelectedGrammarIds] = useState(() =>
    (initialData?.sentence_grammar || []).map((link) => link.grammar_id)
  )

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(sentenceSchema),
    defaultValues: {
      japanese_sentence: initialData?.japanese_sentence || '',
      hiragana: initialData?.hiragana || '',
      romaji: initialData?.romaji || '',
      english_translation: initialData?.english_translation || '',
      marathi_translation: initialData?.marathi_translation || '',
      grammar_explanation: initialData?.grammar_explanation || '',
      notes: initialData?.notes || '',
      difficulty_level: initialData?.difficulty_level || 'beginner',
      jlpt_level: initialData?.jlpt_level || '',
      status: initialData?.status || 'learning',
    },
  })

  function toggleItem(setter, id) {
    setter((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  async function onSubmit(values) {
    setSubmitError('')
    try {
      await onSave({
        ...values,
        vocabulary_ids: selectedVocabIds,
        grammar_ids: selectedGrammarIds,
      })
      onClose()
    } catch (err) {
      setSubmitError(err.message || 'Could not save sentence.')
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
        {/* Japanese Sentence */}
        <div>
          <label className={LABEL_CLASS}>
            Japanese Sentence <span className="text-accent">*</span>
          </label>
          <textarea
            rows={2}
            placeholder="e.g. 毎朝、パンを食べます。"
            className={`${INPUT_CLASS} font-jp text-base`}
            {...register('japanese_sentence')}
          />
          {errors.japanese_sentence && (
            <p className="mt-1 text-xs text-red-600">
              {errors.japanese_sentence.message}
            </p>
          )}
        </div>

        {/* Hiragana & Romaji */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={LABEL_CLASS}>Hiragana Reading (optional)</label>
            <input
              type="text"
              placeholder="e.g. まいあさ、ぱんをたべます。"
              className={`${INPUT_CLASS} font-jp`}
              {...register('hiragana')}
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>Romaji (optional)</label>
            <input
              type="text"
              placeholder="e.g. Maiasa, pan o tabemasu."
              className={INPUT_CLASS}
              {...register('romaji')}
            />
          </div>
        </div>

        {/* English & Marathi Translations */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={LABEL_CLASS}>
              English Translation <span className="text-accent">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. I eat bread every morning."
              className={INPUT_CLASS}
              {...register('english_translation')}
            />
            {errors.english_translation && (
              <p className="mt-1 text-xs text-red-600">
                {errors.english_translation.message}
              </p>
            )}
          </div>

          <div>
            <label className={LABEL_CLASS}>Marathi Translation (optional)</label>
            <input
              type="text"
              placeholder="e.g. मी रोज सकाळी ब्रेड खातो."
              className={INPUT_CLASS}
              {...register('marathi_translation')}
            />
          </div>
        </div>

        {/* Difficulty, JLPT & Status */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className={LABEL_CLASS}>Difficulty Level</label>
            <select className={INPUT_CLASS} {...register('difficulty_level')}>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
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

        {/* Grammar Explanation */}
        <div>
          <label className={LABEL_CLASS}>Grammar Explanation (optional)</label>
          <textarea
            rows={2}
            placeholder="Explain particles, verb conjugation, or sentence pattern used..."
            className={INPUT_CLASS}
            {...register('grammar_explanation')}
          />
        </div>

        {/* Link Vocabulary Used */}
        <div className="rounded-xl border border-line bg-paper/60 p-3.5">
          <div className="mb-2 flex items-center gap-1.5">
            <Link2 className="h-3.5 w-3.5 text-accent" />
            <span className="text-xs font-medium text-ink">
              Vocabulary Used ({selectedVocabIds.length} selected)
            </span>
          </div>

          {vocabularyList.length === 0 ? (
            <p className="text-xs text-ink-muted">
              No vocabulary words saved yet. Add words in the Vocabulary tab to
              link them here.
            </p>
          ) : (
            <div className="flex max-h-28 flex-wrap gap-2 overflow-y-auto pt-1">
              {vocabularyList.map((word) => {
                const isSelected = selectedVocabIds.includes(word.id)
                return (
                  <button
                    key={word.id}
                    type="button"
                    onClick={() => toggleItem(setSelectedVocabIds, word.id)}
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

        {/* Link Grammar Patterns */}
        <div className="rounded-xl border border-line bg-paper/60 p-3.5">
          <div className="mb-2 flex items-center gap-1.5">
            <Link2 className="h-3.5 w-3.5 text-accent" />
            <span className="text-xs font-medium text-ink">
              Grammar Patterns Used ({selectedGrammarIds.length} selected)
            </span>
          </div>

          {grammarList.length === 0 ? (
            <p className="text-xs text-ink-muted">
              No grammar patterns saved yet. Once we build the Grammar module
              next, your saved patterns will appear here automatically.
            </p>
          ) : (
            <div className="flex max-h-28 flex-wrap gap-2 overflow-y-auto pt-1">
              {grammarList.map((rule) => {
                const isSelected = selectedGrammarIds.includes(rule.id)
                return (
                  <button
                    key={rule.id}
                    type="button"
                    onClick={() => toggleItem(setSelectedGrammarIds, rule.id)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs transition-colors ${
                      isSelected
                        ? 'border-accent bg-accent-soft text-accent font-medium'
                        : 'border-line bg-surface text-ink-muted hover:text-ink'
                    }`}
                  >
                    <span className="font-jp">{rule.pattern}</span> (
                    {rule.meaning})
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Personal Notes */}
        <div>
          <label className={LABEL_CLASS}>Personal Notes (optional)</label>
          <textarea
            rows={2}
            placeholder="Context, politeness level, or speaking tips..."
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
            {isEditing ? 'Save Changes' : 'Add Sentence'}
          </Button>
        </div>
      </form>
    </>
  )
}

function SentenceFormModal({
  isOpen,
  onClose,
  onSave,
  vocabularyList = [],
  grammarList = [],
  initialData = null,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Edit Sentence' : 'Add New Sentence'}
      subtitle="Save Japanese sentences with translations, grammar notes, and linked entries."
    >
      {isOpen && (
        <SentenceFormContent
          key={initialData?.id || 'new'}
          initialData={initialData}
          vocabularyList={vocabularyList}
          grammarList={grammarList}
          onSave={onSave}
          onClose={onClose}
        />
      )}
    </Modal>
  )
}

export default SentenceFormModal