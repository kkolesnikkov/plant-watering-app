import { Download } from '@carbon/icons-react'
import { Button, FileUploader, FileUploaderButton, InlineNotification, Menu, MenuItem } from '@carbon/react'
import { useState, useRef, useCallback } from 'react'
import type { Plant, WateringEvent } from '../types'
import { buildExportData, downloadJSON, parseImportData } from '../lib/export'
import { buildCalendarICS, downloadICS } from '../lib/ics'

type ExportMenuProps = {
  plants: Plant[]
  history: WateringEvent[]
  onImportData: (plants: Plant[], history: WateringEvent[]) => void
}

export function ExportMenu({ plants, history, onImportData }: ExportMenuProps) {
  const [importError, setImportError] = useState<string | null>(null)
  const [importPending, setImportPending] = useState<{ plants: Plant[]; history: WateringEvent[] } | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  function handleExportJSON() {
    const data = buildExportData(plants, history)
    downloadJSON(data, 'plant-watering-export.json')
  }

  function handleExportICS() {
    const ics = buildCalendarICS(plants, 90)
    downloadICS(ics, 'plant-watering.ics')
  }

  function handleFileClick() {
    setImportError(null)
    fileInputRef.current?.click()
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    // Reset input so same file can be re-selected
    e.target.value = ''

    const reader = new FileReader()
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : ''
      const result = parseImportData(text)

      if (!result.ok) {
        setImportError(result.error)
        return
      }

      setImportPending({ plants: result.plants, history: result.history })
    }
    reader.onerror = () => {
      setImportError('Не удалось прочитать файл.')
    }
    reader.readAsText(file)
  }

  function handleConfirmImport() {
    if (!importPending) return
    onImportData(importPending.plants, importPending.history)
    setImportPending(null)
    setImportError(null)
  }

  function handleCancelImport() {
    setImportPending(null)
    setImportError(null)
  }

  return (
    <>
      <Menu
        label="Экспорт"
        renderIcon={Download}
        iconDescription="Экспорт данных"
        size="lg"
        aria-label="Экспорт данных"
        style={{ minWidth: 40, minHeight: 40 }}
      >
        <MenuItem key="json" onClick={handleExportJSON} disabled={plants.length === 0}>
          Экспорт JSON
        </MenuItem>
        <MenuItem key="ics" onClick={handleExportICS} disabled={plants.length === 0}>
          Экспорт .ics
        </MenuItem>
        <MenuItem key="import" onClick={handleFileClick}>
          Импорт JSON
        </MenuItem>
      </Menu>

      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        style={{ display: 'none' }}
        onChange={handleFileChange}
        aria-hidden="true"
      />

      {importError && (
        <InlineNotification
          kind="error"
          title="Ошибка импорта"
          subtitle={importError}
          lowContrast
          hideCloseButton
          aria-live="assertive"
        />
      )}

      {importPending && (
        <div className="import-confirm-overlay">
          <div className="import-confirm-dialog" role="dialog" aria-modal="true" aria-label="Подтверждение импорта">
            <div className="import-confirm-dialog__header">
              <h2 className="import-confirm-dialog__title">Подтверждение импорта</h2>
            </div>
            <p className="import-confirm-dialog__text">
              Импорт заменит все текущие данные ({plants.length} растений, {history.length} записей истории).
              Это действие нельзя отменить. Продолжить?
            </p>
            <div className="import-confirm-dialog__actions">
              <Button kind="primary" onClick={handleConfirmImport}>
                Заменить данные
              </Button>
              <Button kind="secondary" onClick={handleCancelImport}>
                Отмена
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
