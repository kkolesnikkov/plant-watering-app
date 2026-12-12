import { Checkmark } from '@carbon/icons-react'
import { useState, useRef, useEffect } from 'react'
import type { ChangeEvent, KeyboardEvent } from 'react'
import { searchPlants, type SuggestedPlant, avgInterval, ruName } from '../data/plantsIndex'
import { pluralDays } from '../lib/date'

type Props = {
  value: string
  onChange: (value: string) => void
  onSelect: (plant: SuggestedPlant) => void
  placeholder?: string
}

const MAX_VISIBLE = 6

export function PlantAutocomplete({ value, onChange, onSelect, placeholder }: Props) {
  const [query, setQuery] = useState(value)
  const [results, setResults] = useState<SuggestedPlant[]>([])
  const [show, setShow] = useState(false)
  const [highlight, setHighlight] = useState(0)

  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setQuery(value)
  }, [value])

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setShow(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  function handleInput(e: ChangeEvent<HTMLInputElement>) {
    const v = e.target.value
    setQuery(v)
    onChange(v)
    if (v.trim().length >= 2) {
      setResults(searchPlants(v))
      setShow(true)
      setHighlight(0)
    } else {
      setShow(false)
    }
  }

  function selectPlant(plant: SuggestedPlant) {
    setQuery(ruName(plant))
    onChange(ruName(plant))
    setShow(false)
    setResults([])
    onSelect(plant)
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (!show || results.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlight((h) => Math.min(h + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlight((h) => Math.max(h - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (results[highlight]) selectPlant(results[highlight])
    } else if (e.key === 'Escape') {
      setShow(false)
    }
  }

  return (
    <div ref={containerRef} className="plant-autocomplete">
      <input
        ref={inputRef}
        type="text"
        className="plant-autocomplete__input"
        value={query}
        onChange={handleInput}
        onKeyDown={handleKeyDown}
        onFocus={() => {
          if (results.length > 0 && query.trim().length >= 2) setShow(true)
        }}
        placeholder={placeholder}
        autoComplete="off"
      />
      {show && results.length > 0 && (
        <ul className="plant-autocomplete__list" role="listbox">
          {results.slice(0, MAX_VISIBLE).map((plant, i) => (
            <li
              key={plant.id}
              className={`plant-autocomplete__item${i === highlight ? ' is-active' : ''}`}
              role="option"
              aria-selected={i === highlight}
              onClick={() => selectPlant(plant)}
              onMouseEnter={() => setHighlight(i)}
            >
              <span className="plant-autocomplete__name">{ruName(plant)}</span>
              <span className="plant-autocomplete__meta">
                {avgInterval(plant)} {pluralDays(avgInterval(plant))} · {plant.category.split(' - ').pop()}
              </span>
              {i !== highlight && (
                <span className="plant-autocomplete__check">
                  <Checkmark />
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
