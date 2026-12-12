import { AnimatePresence, motion } from 'framer-motion'
import React from 'react'
import { Close, TrashCan } from '@carbon/icons-react'
import {
  Button,
  DatePicker,
  DatePickerInput,
  FileUploaderButton,
  InlineLoading,
  NumberInput,
  TextArea,
} from '@carbon/react'
import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import type { Plant, PlantFormValues } from '../types'
import { parseISO, pluralDays, todayISO, toISO } from '../lib/date'
import { compressImage } from '../lib/photo'
import { PlantAutocomplete } from './PlantAutocomplete'
import { avgInterval, buildCareHint, type SuggestedPlant } from '../data/plantsIndex'

const PLANT_EMOJIS = ['🌿', '🌵', '🌸', '🌳', '🌺', '🍀', '🌾', '🪴']

type Props = {
  plant: Plant | null
  onSubmit: (values: PlantFormValues) => void
  onDelete: () => void
  onClose: () => void
}

type Errors = {
  name?: string
  interval?: string
  date?: string
  photo?: string
}

const FOCUSABLE =
  "button:not([disabled]), input:not([disabled]):not([type='file']), textarea:not([disabled])"

const TITLE_ID = 'plant-sheet-title'
const INTERVAL_PRESETS = [5, 7, 10, 14]

export function PlantSheet({ plant, onSubmit, onDelete, onClose }: Props) {
  const isEdit = plant !== null
  const plantName = plant?.name.trim() ?? ''
  const [name, setName] = useState(plant?.name ?? '')
  const [interval, setIntervalValue] = useState(plant ? String(plant.intervalDays) : '7')
  const [lastWateredAt, setLastWateredAt] = useState(plant?.lastWateredAt ?? todayISO())
  const [note, setNote] = useState(plant?.note ?? '')
  const [photo, setPhoto] = useState<string | null>(plant?.photo ?? null)
  const [emoji, setEmoji] = useState<string | null>(
    plant?.photo && PLANT_EMOJIS.includes(plant.photo) ? plant.photo : null,
  )
  const [errors, setErrors] = useState<Errors>({})
  const [photoBusy, setPhotoBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const sheetRef = useRef<HTMLFormElement>(null)
  const noteRef = useRef<HTMLTextAreaElement>(null)
  const confirmRef = useRef<HTMLDivElement>(null)
  const parsedInterval = Number(interval)
  const intervalWord =
    Number.isInteger(parsedInterval) && parsedInterval >= 1 ? pluralDays(parsedInterval) : ''

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function handleKeyDown(event: KeyboardEvent) {
      if (confirmDelete) return
      if (event.key === 'Escape') {
        onClose()
        return
      }
      if (event.key !== 'Tab') return

      const container = sheetRef.current
      if (!container) return
      const items = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE))
      if (items.length === 0) return

      const first = items[0]
      const last = items[items.length - 1]
      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [onClose, confirmDelete])

  useEffect(() => {
    if (!confirmDelete) return

    const dialog = confirmRef.current
    dialog?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        setConfirmDelete(false)
        return
      }
      if (event.key !== 'Tab') return
      if (!dialog) return

      const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE))
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]

      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [confirmDelete])

  useEffect(() => {
    const textarea = noteRef.current
    if (!textarea) return
    textarea.style.height = 'auto'
    textarea.style.height = `${textarea.scrollHeight}px`
  }, [note])

  async function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setPhotoBusy(true)
    setEmoji(null)
    setErrors((prev) => ({ ...prev, photo: undefined }))
    try {
      setPhoto(await compressImage(file))
    } catch {
      setErrors((prev) => ({ ...prev, photo: 'Не удалось обработать фото. Попробуйте другой файл.' }))
    } finally {
      setPhotoBusy(false)
    }
  }

  function handlePlantSelect(plant: SuggestedPlant) {
    setIntervalValue(String(avgInterval(plant)))
    setErrors((prev) => ({ ...prev, interval: undefined }))
    const hint = buildCareHint(plant)
    if (hint && !note) {
      setNote(hint)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmedName = name.trim()
    const intervalNumber = Number(interval)
    const nextErrors: Errors = {}

    if (!trimmedName && !photo && !emoji) {
      nextErrors.name = 'Введите название или добавьте фото/иконку'
    }
    if (!Number.isInteger(intervalNumber) || intervalNumber < 1) {
      nextErrors.interval = 'Целое число от 1'
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(lastWateredAt)) nextErrors.date = 'Укажите дату'

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    onSubmit({
      name: trimmedName,
      note: note.trim(),
      photo: photo || emoji,
      intervalDays: intervalNumber,
      lastWateredAt,
    })
  }

  function handleDelete() {
    if (confirmDelete) onDelete()
  }

  const staggerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08,
        delayChildren: 0.15,
      },
    },
  }

  const fieldVariants = {
    hidden: { opacity: 0, y: 12 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { type: 'spring' as const, stiffness: 300, damping: 24 },
    },
  }

  return (
    <React.Fragment>
    <AnimatePresence>
      <motion.div
        className="sheet-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose()
        }}
      >
        <motion.form
          ref={sheetRef}
          className="sheet"
          role="dialog"
          aria-modal="true"
          aria-labelledby={TITLE_ID}
          noValidate
          onSubmit={handleSubmit}
          initial={{ opacity: 0, scale: 0.92, y: 40 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 40 }}
          transition={{ type: 'spring' as const, stiffness: 350, damping: 28 }}
        >
          <div className="sheet__header">
            <h2 id={TITLE_ID} className="sheet__title">
              {isEdit ? 'Редактирование' : 'Новое растение'}
            </h2>
            <div className="sheet__header-actions">
              {isEdit && (
                <Button
                  kind="ghost"
                  size="lg"
                  className="sheet__icon-btn"
                  renderIcon={TrashCan}
                  iconDescription="Удалить растение"
                  aria-label="Удалить растение"
                  onClick={() => setConfirmDelete(true)}
                />
              )}
              <Button
                kind="ghost"
                size="lg"
                className="sheet__icon-btn"
                renderIcon={Close}
                iconDescription="Закрыть"
                aria-label="Закрыть"
                onClick={onClose}
              />
            </div>
          </div>

          <motion.div variants={staggerVariants} initial="hidden" animate="visible">
            <motion.div className="field" variants={fieldVariants}>
              <span className="field__label">Фото</span>
              <div className="photo-section">
                <div className="photo-preview">
                  {photo ? (
                    <img src={photo} alt="" />
                  ) : emoji ? (
                    <span className="card__emoji">{emoji}</span>
                  ) : (
                    <span className="card__emoji">🌿</span>
                  )}
                </div>
                {(emoji || photo) && !photoBusy && (
                  <Button kind="ghost" size="md" onClick={() => { setPhoto(null); setEmoji(null); }}>
                    Убрать фото
                  </Button>
                )}
              </div>
              {!photo && !emoji ? (
                <>
                  {photoBusy && <InlineLoading status="active" description="Обработка…" />}
                  {!photoBusy && (
                    <>
                      <FileUploaderButton
                        id="plant-photo"
                        labelText="Добавить фото"
                        accept={['image/*']}
                        buttonKind="tertiary"
                        disableLabelChanges
                        onChange={handlePhotoChange}
                      />
                      <span className="photo-section__or">или</span>
                      <div className="emoji-picker" aria-label="Выбрать иконку">
                        {PLANT_EMOJIS.map((e) => (
                          <button
                            key={e}
                            type="button"
                            className={emoji === e ? 'emoji-pick is-active' : 'emoji-pick'}
                            aria-pressed={emoji === e}
                            onClick={() => {
                              setPhoto(null)
                              setEmoji(emoji === e ? null : e)
                            }}
                          >
                            {e}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </>
              ) : null}
              {errors.photo && <p className="field__error">{errors.photo}</p>}
            </motion.div>

            <motion.div className="field" variants={fieldVariants}>
              <PlantAutocomplete
                value={name}
                onChange={setName}
                onSelect={handlePlantSelect}
                placeholder="Например, Monstera"
              />
              <span className="field__hint">Можно не заполнять, если добавлено фото.</span>
              {errors.name && <p className="field__error">{errors.name}</p>}
            </motion.div>

            <motion.div className="field" variants={fieldVariants}>
              <div className="interval-field">
                <NumberInput
                  id="plant-interval"
                  label="Интервал"
                  min={1}
                  step={1}
                  value={interval}
                  invalid={Boolean(errors.interval)}
                  invalidText={errors.interval}
                  onChange={(_event, state) => setIntervalValue(String(state.value ?? ''))}
                />
                {intervalWord && (
                  <span className="interval-field__suffix" aria-hidden="true">
                    {intervalWord}
                  </span>
                )}
              </div>
              <div className="interval-presets" aria-label="Быстрый выбор интервала">
                {INTERVAL_PRESETS.map((days) => (
                  <button
                    key={days}
                    type="button"
                    className={
                      parsedInterval === days ? 'interval-preset is-active' : 'interval-preset'
                    }
                    aria-pressed={parsedInterval === days}
                    onClick={() => {
                      setIntervalValue(String(days))
                      setErrors((prev) => ({ ...prev, interval: undefined }))
                    }}
                  >
                    {days} {pluralDays(days)}
                  </button>
                ))}
              </div>
            </motion.div>

            <motion.div className="field" variants={fieldVariants}>
              <DatePicker
                datePickerType="single"
                locale="ru"
                dateFormat="d.m.Y"
                maxDate={new Date()}
                value={parseISO(lastWateredAt)}
                onChange={(dates) => {
                  const date = dates?.[0]
                  if (date) setLastWateredAt(toISO(date))
                }}
              >
                <DatePickerInput
                  id="plant-last-watered"
                  labelText="Последний полив"
                  placeholder="дд.мм.гггг"
                />
              </DatePicker>
              {errors.date && <p className="field__error">{errors.date}</p>}
            </motion.div>

            <motion.div className="field" variants={fieldVariants}>
              <TextArea
                ref={noteRef}
                id="plant-note"
                labelText="Заметка"
                rows={3}
                value={note}
                placeholder="Восточное окно, любит мягкую воду…"
                onChange={(event) => setNote(event.target.value)}
              />
            </motion.div>
          </motion.div>

          <motion.div
            className="sheet__actions"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
          >
            <Button type="submit" kind="primary" size="md" disabled={photoBusy}>
              Сохранить
            </Button>
          </motion.div>
        </motion.form>
      </motion.div>
    </AnimatePresence>

      {confirmDelete && isEdit && (
        <AnimatePresence>
          <motion.div
            className="confirm-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setConfirmDelete(false)
            }}
          >
            <motion.div
              ref={confirmRef}
              className="confirm-dialog"
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="confirm-delete-title"
              tabIndex={-1}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: 'spring' as const, stiffness: 400, damping: 25 }}
            >
              <div className="confirm-dialog__header">
                <h3 id="confirm-delete-title" className="confirm-dialog__title">
                  Удалить растение?
                </h3>
                <Button
                  kind="ghost"
                  size="lg"
                  className="sheet__icon-btn"
                  renderIcon={Close}
                  iconDescription="Закрыть"
                  aria-label="Закрыть"
                  onClick={() => setConfirmDelete(false)}
                />
              </div>
              <p className="confirm-dialog__text">
                {plantName
                  ? `Удалить «${plantName}»? Это действие нельзя отменить.`
                  : 'Удалить растение? Это действие нельзя отменить.'}
              </p>
              <div className="confirm-dialog__actions">
                <Button kind="danger" size="md" onClick={handleDelete}>
                  Удалить
                </Button>
                <Button kind="ghost" size="md" onClick={() => setConfirmDelete(false)}>
                  Отмена
                </Button>
              </div>
            </motion.div>
          </motion.div>
        </AnimatePresence>
      )}
    </React.Fragment>
  )
}
