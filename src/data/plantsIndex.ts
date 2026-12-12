/**
 * Обёртка над PlantFolio-датасетом + русские названия.
 *
 * Поиск работает по обоим языкам:
 *  - Вводишь «монстера» → находишь монстеру
 *  - Вводишь «monstera» → находишь монстеру
 *  - В результатах показывается русское название
 */
import plantData from './plants.json'
import { RUSSIAN_NAMES } from './russianNames'

type RawPlant = (typeof plantData)[number]

export interface SuggestedPlant {
  id: string
  typeName: string
  springInterval: number
  summerInterval: number
  fallInterval: number
  winterInterval: number
  lightPreference: string
  humidityPreference: string
  plantToxicity: string
  category: string
  description: string
  careTips: string
}

const RAW: RawPlant[] = (plantData as unknown[]).filter(
  (p): p is RawPlant =>
    typeof p === 'object' &&
    p !== null &&
    !('_metadata' in p) &&
    typeof (p as Record<string, unknown>).typeName === 'string',
)

const PLANTS: SuggestedPlant[] = RAW as unknown as SuggestedPlant[]

/**
 * Получить русское название растения.
 * Если нет — вернуть английское.
 */
export function ruName(plant: SuggestedPlant): string {
  return RUSSIAN_NAMES[plant.id] ?? plant.typeName
}

/**
 * Построить поисковый индекс: [ruName, typeName, id]
 * Нормализовано к нижнему регистру, убраны спецсимволы.
 */
type SearchEntry = {
  normalizedRu: string
  normalizedEn: string
  id: string
  typeName: string
}

const SEARCH_INDEX: SearchEntry[] = PLANTS.map((p) => ({
  normalizedRu: normalize(ruName(p)),
  normalizedEn: normalize(p.typeName),
  id: p.id,
  typeName: p.typeName,
}))

function normalize(s: string): string {
  return s.toLowerCase().replace(/[^a-zа-яё0-9\s]/gi, ' ').replace(/\s+/g, ' ').trim()
}

/**
 * Найти растения по подстроке.
 * Ищет по русскому И английскому названию.
 * Результат сортируется: точные совпадения рус. назв. — первыми.
 */
export function searchPlants(query: string, limit = 8): SuggestedPlant[] {
  const q = normalize(query)
  if (q.length < 2) return []

  const scored = PLANTS.map((plant) => {
    const en = SEARCH_INDEX.find((e) => e.id === plant.id)
    if (!en) return null

    const score = scoreMatch(en, q)
    return score > 0 ? { plant, score } : null
  })
    .filter(Boolean) as { plant: SuggestedPlant; score: number }[]

  scored.sort((a, b) => b.score - a.score)
  return scored.slice(0, limit).map((s) => s.plant)
}

function scoreMatch(entry: SearchEntry, query: string): number {
  const ru = entry.normalizedRu
  const en = entry.normalizedEn

  // Точное совпадение русского названия — макс. вес
  if (ru === query) return 1000

  // Точное совпадение английского — чуть ниже
  if (en === query) return 900

  // Начинается с русского — высоко
  if (ru.startsWith(query)) return 500

  // Начинается с английского
  if (en.startsWith(query)) return 450

  // Содержится в русском
  if (ru.includes(query)) return 200

  // Содержится в английском
  if (en.includes(query)) return 150

  // Подстрока по словам (каждое слово запроса должно найтись)
  const words = query.split(/\s+/)
  let allMatch = true
  for (const word of words) {
    if (!ru.includes(word) && !en.includes(word)) {
      allMatch = false
      break
    }
  }
  if (allMatch) return 100

  return 0
}

/**
 * Получить средний интервал полива (сезоны) для подсказки.
 */
export function avgInterval(plant: SuggestedPlant): number {
  const vals = [
    plant.springInterval,
    plant.summerInterval,
    plant.fallInterval,
    plant.winterInterval,
  ].filter((v) => v != null)
  return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length)
}

/**
 * Сформировать текст подсказки для заметки из данных растения.
 */
export function buildCareHint(plant: SuggestedPlant): string {
  const light = formatLight(plant.lightPreference)
  const toxic = formatToxicity(plant.plantToxicity)
  const tips = plant.careTips.split('. ').slice(0, 3).map((s) => s.trim()).filter(Boolean)
  const parts = [light, tips.join('. '), toxic].filter(Boolean)
  return parts.join(' | ')
}

function formatLight(pref: string): string {
  const map: Record<string, string> = {
    lowIndirect: 'Свет: мало непрямых лучей',
    brightIndirect: 'Свет: рассеянный яркий',
  }
  return map[pref] ?? ''
}

function formatToxicity(tox: string): string {
  const map: Record<string, string> = {
    toxic: 'Токсично для животных',
    mildlyToxic: 'Слаботоксично',
    nonToxic: 'Нетоксично',
  }
  return map[tox] ?? ''
}
