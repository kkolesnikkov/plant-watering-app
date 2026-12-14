import type { Plant, WateringEvent } from '../types'

// Reuse validation from storage.ts — mirrors isPlant / isWateringEvent
function isPlant(value: unknown): value is Plant {
  if (typeof value !== 'object' || value === null) return false
  const p = value as Record<string, unknown>
  return (
    typeof p.id === 'string' &&
    typeof p.name === 'string' &&
    typeof p.note === 'string' &&
    (p.photo === null || typeof p.photo === 'string') &&
    typeof p.intervalDays === 'number' &&
    Number.isInteger(p.intervalDays) &&
    p.intervalDays >= 1 &&
    typeof p.lastWateredAt === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(p.lastWateredAt)
  )
}

function isWateringEvent(value: unknown): value is WateringEvent {
  if (typeof value !== 'object' || value === null) return false
  const e = value as Record<string, unknown>
  return (
    typeof e.id === 'string' &&
    typeof e.plantId === 'string' &&
    typeof e.wateredAt === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(e.wateredAt)
  )
}

export type ExportData = {
  version: string
  exportedAt: string
  plants: Plant[]
  history: WateringEvent[]
}

/**
 * Экспорт растений и истории текущего пользователя в структурированный JSON.
 * Содержит только plants и history — без паролей, хешей и других аккаунтов.
 */
export function buildExportData(plants: Plant[], history: WateringEvent[]): ExportData {
  return {
    version: '1.3',
    exportedAt: new Date().toISOString().slice(0, 10),
    plants,
    history,
  }
}

/**
 * Генерирует Blob из ExportData и запускает скачивание.
 */
export function downloadJSON(data: ExportData, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/**
 * Валидирует и парсит JSON-строку импорта.
 * Возвращает { ok: true; plants; history } или { ok: false; error }.
 */
export function parseImportData(raw: string):
  | { ok: true; plants: Plant[]; history: WateringEvent[] }
  | { ok: false; error: string } {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, error: 'Файл не является валидным JSON.' }
  }

  if (typeof parsed !== 'object' || parsed === null) {
    return { ok: false, error: 'Ожидается объект JSON.' }
  }

  const obj = parsed as Record<string, unknown>

  // version
  if (typeof obj.version !== 'string' || !/^1\./.test(obj.version)) {
    return { ok: false, error: 'Отсутствует или неверен параметр version.' }
  }

  // plants
  if (!Array.isArray(obj.plants)) {
    return { ok: false, error: 'Отсутствует массив plants.' }
  }
  const plants = obj.plants.filter(isPlant)
  if (plants.length === 0 && obj.plants.length > 0) {
    return { ok: false, error: 'Массив plants не содержит валидных растений.' }
  }

  // history
  if (!Array.isArray(obj.history)) {
    return { ok: false, error: 'Отсутствует массив history.' }
  }
  const history = obj.history.filter(isWateringEvent)

  return { ok: true, plants, history }
}
