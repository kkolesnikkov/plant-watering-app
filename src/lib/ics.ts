import type { Plant } from '../types'
import { addDaysISO, parseISO, todayISO } from './date'
import { nextWateringDate } from './schedule'

/**
 * Форматирует ISO-дату как YYYYMMDD для .ics DTSTART.
 */
function formatICSDate(iso: string): string {
  return iso.replace(/-/g, '')
}

/**
 * Форматирует ISO-дату в читаемый вид: «14 декабря 2026».
 */
function formatICSDatePretty(iso: string): string {
  const date = parseISO(iso)
  const months = [
    'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
    'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
  ]
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`
}

/**
 * Генерирует содержимое .ics-файла с будущими поливами.
 * Для каждого растения прогнозирует даты от today до today + 90 дней.
 * Каждый день полива — отдельный VEVENT с floating time.
 */
export function buildCalendarICS(plants: Plant[], daysAhead: number = 90): string {
  const today = todayISO()
  const end = addDaysISO(today, daysAhead)

  const events: { date: string; name: string; description: string }[] = []

  for (const plant of plants) {
    let date: string | null = null
    // Project from next watering date
    date = nextWateringDate(plant)

    // Skip if already past
    while (date < today) {
      date = addDaysISO(date, plant.intervalDays)
    }

    // Generate events within range
    let guard = 0
    while (date <= end && guard < 500) {
      events.push({
        date,
        name: plant.name || 'Без имени',
        description: formatICSDatePretty(date),
      })
      date = addDaysISO(date, plant.intervalDays)
      guard += 1
    }
  }

  // Sort by date
  events.sort((a, b) => a.date.localeCompare(b.date))

  // Build ICS text
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Plant Watering//RU',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ]

  for (const event of events) {
    lines.push('BEGIN:VEVENT')
    lines.push(`DTSTART;VALUE=DATE:${formatICSDate(event.date)}`)
    lines.push(`SUMMARY:Полить ${event.name}`)
    lines.push(`DESCRIPTION:${event.description}`)
    lines.push(`UID:${event.date}-${event.name.replace(/\s+/g, '_')}@plant-watering`)
    lines.push('END:VEVENT')
  }

  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}

/**
 * Генерирует Blob из .ics-строки и запускает скачивание.
 */
export function downloadICS(icsText: string, filename: string): void {
  const blob = new Blob([icsText], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
