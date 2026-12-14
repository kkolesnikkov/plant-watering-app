import { useCallback, useEffect, useState } from 'react'
import type { Plant, PlantFormValues, WateringEvent } from '../types'
import { todayISO } from '../lib/date'
import { makeId } from '../lib/id'
import {
  loadOrInitHistory,
  loadOrInitPlants,
  saveHistory,
  savePlants,
} from '../lib/storage'

export type WaterUndo = {
  plantId: string
  previousLastWateredAt: string
  wateredAt: string
  eventId: string | null
}

function addWatering(
  history: WateringEvent[],
  plantId: string,
  wateredAt: string,
): WateringEvent[] {
  if (history.some((event) => event.plantId === plantId && event.wateredAt === wateredAt)) {
    return history
  }
  return [...history, { id: makeId(), plantId, wateredAt }]
}

export function usePlants(userId: string) {
  const [plants, setPlants] = useState<Plant[]>(() => loadOrInitPlants(userId))
  const [history, setHistory] = useState<WateringEvent[]>(() => loadOrInitHistory(userId, plants))
  const [storageError, setStorageError] = useState(false)

  useEffect(() => {
    try {
      savePlants(userId, plants)
      saveHistory(userId, history)
      setStorageError(false)
    } catch {
      setStorageError(true)
    }
  }, [plants, history, userId])

  const addPlant = useCallback((values: PlantFormValues) => {
    const plant: Plant = { ...values, id: makeId() }
    setPlants((prev) => [...prev, plant])
    setHistory((prev) => addWatering(prev, plant.id, plant.lastWateredAt))
  }, [])

  const updatePlant = useCallback(
    (id: string, values: PlantFormValues) => {
      const previous = plants.find((plant) => plant.id === id)
      if (previous && previous.lastWateredAt !== values.lastWateredAt) {
        setHistory((prev) => addWatering(prev, id, values.lastWateredAt))
      }
      setPlants((prev) => prev.map((plant) => (plant.id === id ? { ...plant, ...values } : plant)))
    },
    [plants],
  )

  const removePlant = useCallback((id: string) => {
    setPlants((prev) => prev.filter((plant) => plant.id !== id))
    setHistory((prev) => prev.filter((event) => event.plantId !== id))
  }, [])

  const waterPlant = useCallback(
    (id: string): WaterUndo | null => {
      const plant = plants.find((item) => item.id === id)
      if (!plant) return null

      const wateredAt = todayISO()
      const alreadyRecorded = history.some(
        (event) => event.plantId === id && event.wateredAt === wateredAt,
      )
      const event = alreadyRecorded
        ? null
        : { id: makeId(), plantId: id, wateredAt }

      setPlants((prev) =>
        prev.map((item) => (item.id === id ? { ...item, lastWateredAt: wateredAt } : item)),
      )
      if (event) {
        setHistory((prev) =>
          prev.some(
            (item) => item.plantId === event.plantId && item.wateredAt === event.wateredAt,
          )
            ? prev
            : [...prev, event],
        )
      }

      return {
        plantId: id,
        previousLastWateredAt: plant.lastWateredAt,
        wateredAt,
        eventId: event?.id ?? null,
      }
    },
    [plants, history],
  )

  const waterPlants = useCallback(
    (ids: string[]): WaterUndo[] => {
      const uniqueIds = new Set(ids)
      const targets = plants.filter((plant) => uniqueIds.has(plant.id))
      if (targets.length === 0) return []

      const wateredAt = todayISO()
      const snapshots: WaterUndo[] = []
      const events: WateringEvent[] = []

      for (const plant of targets) {
        const alreadyRecorded =
          history.some(
            (event) => event.plantId === plant.id && event.wateredAt === wateredAt,
          ) ||
          events.some((event) => event.plantId === plant.id && event.wateredAt === wateredAt)
        const event = alreadyRecorded
          ? null
          : { id: makeId(), plantId: plant.id, wateredAt }

        snapshots.push({
          plantId: plant.id,
          previousLastWateredAt: plant.lastWateredAt,
          wateredAt,
          eventId: event?.id ?? null,
        })
        if (event) events.push(event)
      }

      setPlants((prev) =>
        prev.map((plant) =>
          uniqueIds.has(plant.id) ? { ...plant, lastWateredAt: wateredAt } : plant,
        ),
      )
      if (events.length > 0) {
        setHistory((prev) => {
          const recorded = new Set(
            prev.map((event) => `${event.plantId}:${event.wateredAt}`),
          )
          const missing = events.filter(
            (event) => !recorded.has(`${event.plantId}:${event.wateredAt}`),
          )
          return missing.length > 0 ? [...prev, ...missing] : prev
        })
      }

      return snapshots
    },
    [plants, history],
  )

  const undoWater = useCallback((snapshot: WaterUndo) => {
    setPlants((prev) =>
      prev.map((plant) =>
        plant.id === snapshot.plantId
          ? { ...plant, lastWateredAt: snapshot.previousLastWateredAt }
          : plant,
      ),
    )
    if (snapshot.eventId) {
      setHistory((prev) => prev.filter((event) => event.id !== snapshot.eventId))
    }
  }, [])

  const restorePlant = useCallback((plant: Plant, events: WateringEvent[]) => {
    setPlants((prev) => (prev.some((item) => item.id === plant.id) ? prev : [...prev, plant]))
    setHistory((prev) => {
      const existing = new Set(prev.map((event) => event.id))
      const missing = events.filter((event) => !existing.has(event.id))
      return missing.length > 0 ? [...prev, ...missing] : prev
    })
  }, [])

  const replaceData = useCallback((newPlants: Plant[], newHistory: WateringEvent[]) => {
    setPlants(newPlants)
    setHistory(newHistory)
  }, [])

  return {
    plants,
    history,
    storageError,
    addPlant,
    updatePlant,
    removePlant,
    waterPlant,
    waterPlants,
    undoWater,
    restorePlant,
    replaceData,
  }
}
