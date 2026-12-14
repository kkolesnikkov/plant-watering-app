import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight } from '@carbon/icons-react'
import { Button } from '@carbon/react'
import { useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import type { Plant, WateringEvent } from '../types'
import {
  buildMonthGrid,
  formatSelectedDate,
  getCalendarEvents,
  monthKey,
  monthTitle,
  WEEKDAY_SHORT,
} from '../lib/calendar'
import { parseISO } from '../lib/date'

type Props = {
  plants: Plant[]
  history: WateringEvent[]
  today: string
  onBack: () => void
}

const PLANT_COLORS = [
  '#9ad68e',
  '#8ab4f8',
  '#f0c674',
  '#ff9a91',
  '#c7a6ff',
  '#7fd1c8',
  '#f5a97f',
  '#b8e986',
]

export function CalendarScreen({ plants, history, today, onBack }: Props) {
  const todayDate = parseISO(today)
  const [month, setMonth] = useState(
    () => new Date(todayDate.getFullYear(), todayDate.getMonth(), 1),
  )
  const [selected, setSelected] = useState(today)
  const [filter, setFilter] = useState<string>('all')

  const grid = useMemo(() => buildMonthGrid(month), [month])
  const plantMap = useMemo(() => new Map(plants.map((plant) => [plant.id, plant])), [plants])
  const plantIndex = useMemo(
    () => new Map(plants.map((plant, index) => [plant.id, index])),
    [plants],
  )
  const events = useMemo(
    () => getCalendarEvents(plants, history, grid[0], grid[grid.length - 1], today),
    [plants, history, grid, today],
  )
  const visibleEvents = useMemo(
    () => (filter === 'all' ? events : events.filter((event) => event.plantId === filter)),
    [events, filter],
  )
  const eventsByDate = useMemo(() => {
    const map = new Map<string, typeof visibleEvents>()
    for (const event of visibleEvents) {
      const list = map.get(event.date) ?? []
      list.push(event)
      map.set(event.date, list)
    }
    return map
  }, [visibleEvents])

  const selectedEvents = eventsByDate.get(selected) ?? []

  function colorFor(plantId: string): string {
    const index = plantIndex.get(plantId) ?? 0
    return PLANT_COLORS[index % PLANT_COLORS.length]
  }

  function shiftMonth(delta: number) {
    const next = new Date(month.getFullYear(), month.getMonth() + delta, 1)
    setMonth(next)
    setSelected(
      `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-01`,
    )
  }

  function selectDay(date: string) {
    setSelected(date)
    const dateMonth = date.slice(0, 7)
    if (dateMonth !== monthKey(month)) {
      const parsed = parseISO(date)
      setMonth(new Date(parsed.getFullYear(), parsed.getMonth(), 1))
    }
  }

  function goToday() {
    const parsed = parseISO(today)
    setMonth(new Date(parsed.getFullYear(), parsed.getMonth(), 1))
    setSelected(today)
  }

  return (
    <main className="calendar">
      <header className="calendar__header">
        <h1 className="calendar__title">Календарь</h1>
        <Button
          kind="ghost"
          size="lg"
          className="cal-icon-btn"
          renderIcon={ArrowLeft}
          iconDescription="Назад"
          aria-label="Назад к растениям"
          onClick={onBack}
        />
      </header>

      <div className="cal-filters" role="group" aria-label="Фильтр по растениям">
        <button
          type="button"
          className={filter === 'all' ? 'cal-filter is-active' : 'cal-filter'}
          onClick={() => setFilter('all')}
        >
          Все
        </button>
        {plants.map((plant) => (
          <button
            key={plant.id}
            type="button"
            className={filter === plant.id ? 'cal-filter is-active' : 'cal-filter'}
            onClick={() => setFilter(plant.id)}
          >
            <span
              className="cal-filter__dot"
              style={{ '--cal-color': colorFor(plant.id) } as CSSProperties}
            />
            <span className="cal-filter__label">{plant.name.trim() || 'Без названия'}</span>
          </button>
        ))}
      </div>

      <div className="cal-monthbar">
        <Button
          kind="ghost"
          size="lg"
          className="cal-icon-btn"
          renderIcon={ArrowLeft}
          iconDescription="Предыдущий месяц"
          aria-label="Предыдущий месяц"
          onClick={() => shiftMonth(-1)}
        />
        <div className="cal-monthbar__center">
          <span className="cal-monthbar__title">{monthTitle(month)}</span>
          <button type="button" className="cal-today" onClick={goToday}>
            Сегодня
          </button>
        </div>
        <Button
          kind="ghost"
          size="lg"
          className="cal-icon-btn"
          renderIcon={ArrowRight}
          iconDescription="Следующий месяц"
          aria-label="Следующий месяц"
          onClick={() => shiftMonth(1)}
        />
      </div>

      <div className="cal-weekdays" aria-hidden="true">
        {WEEKDAY_SHORT.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>

      <div className="cal-grid" aria-label={`Календарь, ${monthTitle(month)}`}>
        {grid.map((date) => {
          const dayEvents = eventsByDate.get(date) ?? []
          const parsed = parseISO(date)
          const outside = !date.startsWith(monthKey(month))
          const isToday = date === today
          const isSelected = date === selected
          const classNames = [
            'cal-day',
            outside ? 'is-outside' : '',
            isToday ? 'is-today' : '',
            isSelected ? 'is-selected' : '',
          ]
            .filter(Boolean)
            .join(' ')

          const monthName = monthTitle(month)

          return (
            <button
              key={date}
              type="button"
              className={classNames}
              aria-label={`${parsed.getDate()} ${monthName}, поливов: ${dayEvents.length}`}
              aria-pressed={isSelected}
              aria-current={isToday ? 'date' : undefined}
              onClick={() => selectDay(date)}
            >
              <span className="cal-day__num">{parsed.getDate()}</span>
              <span className="cal-day__dots">
                {dayEvents.slice(0, 3).map((event) => (
                  <span
                    key={event.id}
                    className={event.kind === 'done' ? 'cal-dot is-done' : 'cal-dot is-planned'}
                    style={{ '--cal-color': colorFor(event.plantId) } as CSSProperties}
                  />
                ))}
                {dayEvents.length > 3 && (
                  <span className="cal-day__more">+{dayEvents.length - 3}</span>
                )}
              </span>
            </button>
          )
        })}
      </div>

      <section className="cal-daylist" aria-live="polite">
        <AnimatePresence mode="wait">
          <motion.div
            key={selected}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            <div className="cal-daylist__header">
              <h2 className="cal-daylist__title">{formatSelectedDate(selected)}</h2>
              {selected === today && <span className="cal-daylist__today">Сегодня</span>}
            </div>

            {selectedEvents.length === 0 ? (
              <p className="cal-daylist__empty">В этот день поливов нет.</p>
            ) : (
              <ul className="cal-events">
                {[...selectedEvents]
                  .sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'done' ? -1 : 1))
                  .map((event) => {
                    const plant = plantMap.get(event.plantId)
                    if (!plant) return null
                    return (
                      <li key={event.id} className="cal-event">
                        <span className="cal-event__photo" aria-hidden="true">
                          {plant.photo?.startsWith('data:image/') ? (
                            <img src={plant.photo} alt="" />
                          ) : (
                            <span className="cal-event__emoji">
                              {plant.photo ?? '🌿'}
                            </span>
                          )}
                        </span>
                        <span className="cal-event__text">
                          <span className="cal-event__name">
                            {plant.name.trim() || 'Без названия'}
                          </span>
                          <span
                            className={
                              event.kind === 'done'
                                ? 'cal-event__kind is-done'
                                : 'cal-event__kind is-planned'
                            }
                          >
                            {event.kind === 'done' ? 'Полив был' : 'Предстоит'}
                          </span>
                        </span>
                        <span
                          className={
                            event.kind === 'done'
                              ? 'cal-event__mark is-done'
                              : 'cal-event__mark is-planned'
                          }
                          style={{ '--cal-color': colorFor(event.plantId) } as CSSProperties}
                        />
                      </li>
                    )
                  })}
              </ul>
            )}
          </motion.div>
        </AnimatePresence>
      </section>
    </main>
  )
}
