import { Add, Calendar as CalendarIcon, Logout } from '@carbon/icons-react'
import { Button, InlineNotification, Tag } from '@carbon/react'
import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AuthScreen } from './components/AuthScreen'
import { CalendarScreen } from './components/CalendarScreen'
import { ExportMenu } from './components/ExportMenu'
import { IntroLoadingScreen } from './components/IntroLoadingScreen'
import { PlantCard } from './components/PlantCard'
import { PlantSheet } from './components/PlantSheet'
import { UndoToast } from './components/UndoToast'
import { useAuth } from './hooks/useAuth'
import { usePlants } from './hooks/usePlants'
import { useToday } from './hooks/useToday'
import { hasAccounts } from './lib/auth'
import { dueCount, daysLeft, getStatus, sortByUrgency } from './lib/schedule'
import type { Plant, PlantFormValues, WateringEvent } from './types'

const INTRO_DURATION = 3000

type SheetState = { mode: 'create' } | { mode: 'edit'; id: string } | null
type View = 'list' | 'calendar'

type UndoState = {
  token: number
  message: string
  undo: () => void
} | null

type PlantsAppProps = {
  userId: string
  onLogout: () => void
}

function PlantsApp({ userId, onLogout }: PlantsAppProps) {
  const {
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
  } = usePlants(userId)
  const [sheet, setSheet] = useState<SheetState>(null)
  const [view, setView] = useState<View>('list')
  const [undo, setUndo] = useState<UndoState>(null)
  const undoToken = useRef(0)

  const today = useToday()
  const sorted = useMemo(() => sortByUrgency(plants, today), [plants, today])
  const due = useMemo(() => dueCount(plants, today), [plants, today])
  const duePlants = useMemo(
    () => plants.filter((plant) => daysLeft(plant, today) <= 0),
    [plants, today],
  )

  const sheetPlant = sheet?.mode === 'edit' ? plants.find((plant) => plant.id === sheet.id) ?? null : null

  function showUndo(message: string, action: () => void) {
    undoToken.current += 1
    setUndo({ token: undoToken.current, message, undo: action })
  }

  function openSheet(next: SheetState) {
    setUndo(null)
    setSheet(next)
  }

  function handleSubmit(values: PlantFormValues) {
    if (sheet?.mode === 'edit') {
      updatePlant(sheet.id, values)
    } else {
      addPlant(values)
    }
    setSheet(null)
  }

  function handleDelete() {
    if (sheet?.mode === 'edit') {
      const plant = plants.find((item) => item.id === sheet.id)
      const events = history.filter((event) => event.plantId === sheet.id)
      if (plant) {
        removePlant(plant.id)
        showUndo('Растение удалено', () => restorePlant(plant, events))
      }
    }
    setSheet(null)
  }

  function handleWater(id: string) {
    const snapshot = waterPlant(id)
    if (snapshot) showUndo('Полито', () => undoWater(snapshot))
  }

  function handleWaterAll() {
    const snapshots = waterPlants(duePlants.map((plant) => plant.id))
    if (snapshots.length === 0) return
    showUndo(`Полито ${snapshots.length}`, () => {
      for (const snapshot of snapshots) undoWater(snapshot)
    })
  }

  function handleImportData(newPlants: Plant[], newHistory: WateringEvent[]) {
    replaceData(newPlants, newHistory)
    showUndo(`Импортировано ${newPlants.length} растений`, () => {
      // No undo for import — data could be very different
    })
  }

  if (view === 'calendar') {
    return (
      <>
        <AnimatePresence mode="wait">
          <motion.div
            key="calendar"
            initial={{ opacity: 0, x: 60 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -60 }}
            transition={{ duration: 0.35, ease: [0.25, 0.1, 0.25, 1] }}
          >
            <CalendarScreen
              plants={plants}
              history={history}
              today={today}
              onBack={() => setView('list')}
            />
          </motion.div>
        </AnimatePresence>
        {undo && (
          <UndoToast
            key={undo.token}
            message={undo.message}
            onUndo={() => {
              undo.undo()
              setUndo(null)
            }}
            onDismiss={() => setUndo(null)}
          />
        )}
      </>
    )
  }

  return (
    <>
      <AnimatePresence mode="wait">
        <motion.div
          key="list"
          initial={{ opacity: 0, x: -60 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 60 }}
          transition={{ duration: 0.35, ease: [0.25, 0.1, 0.25, 1] }}
        >
          <main className="app">
            <header className="app__header">
              <h1 className="app__title">График полива</h1>
              <div className="app__header-actions">
                {plants.length > 0 &&
                  (due > 0 ? (
                    <Tag type="red">Ожидают полива: {due}</Tag>
                  ) : (
                    <Tag type="green">Всё полито</Tag>
                  ))}
                {plants.length > 0 && (
                  <ExportMenu
                    plants={plants}
                    history={history}
                    onImportData={handleImportData}
                  />
                )}
                <Button
                  kind="ghost"
                  size="lg"
                  className="header__icon-btn"
                  renderIcon={CalendarIcon}
                  iconDescription="Календарь"
                  aria-label="Календарь"
                  onClick={() => setView('calendar')}
                />
                <Button
                  kind="ghost"
                  size="lg"
                  className="header__icon-btn"
                  renderIcon={Logout}
                  iconDescription="Выйти"
                  aria-label="Выйти"
                  onClick={onLogout}
                />
              </div>
            </header>

            {storageError && (
              <InlineNotification
                kind="error"
                title="Не хватает места в браузере"
                subtitle="Удалите фото у некоторых растений, чтобы сохранить изменения."
                lowContrast
                hideCloseButton
              />
            )}

            {duePlants.length >= 2 && (
              <Button kind="primary" className="bulk-water" onClick={handleWaterAll}>
                Полить все · {duePlants.length}
              </Button>
            )}

            {sorted.length === 0 ? (
              <div className="empty">
                <p className="empty__title">Пока нет растений</p>
                <Button kind="primary" onClick={() => openSheet({ mode: 'create' })}>
                  Добавить растение
                </Button>
              </div>
            ) : (
              <ul className="list">
                {sorted.map((plant) => (
                  <motion.li
                    key={plant.id}
                    layout
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ type: 'spring' as const, stiffness: 350, damping: 24 }}
                  >
                    <PlantCard
                      plant={plant}
                      status={getStatus(plant, today)}
                      onWater={() => handleWater(plant.id)}
                      onEdit={() => openSheet({ mode: 'edit', id: plant.id })}
                    />
                  </motion.li>
                ))}
              </ul>
            )}

            {undo && (
              <UndoToast
                key={undo.token}
                message={undo.message}
                onUndo={() => {
                  undo.undo()
                  setUndo(null)
                }}
                onDismiss={() => setUndo(null)}
              />
            )}

            {sheet && (
              <PlantSheet
                key={sheet.mode === 'edit' ? sheet.id : 'new'}
                plant={sheetPlant}
                onSubmit={handleSubmit}
                onDelete={handleDelete}
                onClose={() => setSheet(null)}
              />
            )}
          </main>
        </motion.div>
      </AnimatePresence>

      {/* FAB outside motion.div — not affected by transform */}
      {view === 'list' && (
        <Button
          kind="primary"
          size="lg"
          className="add-plant-btn"
          renderIcon={Add}
          iconDescription="Добавить растение"
          aria-label="Добавить растение"
          onClick={() => openSheet({ mode: 'create' })}
        />
      )}
    </>
  )
}

export default function App() {
  const { user, login, register, logout, googleLogin } = useAuth()
  const [showIntro, setShowIntro] = useState(true)

  useEffect(() => {
    const timer = window.setTimeout(() => setShowIntro(false), INTRO_DURATION)
    return () => window.clearTimeout(timer)
  }, [])

  if (showIntro) {
    return (
      <AnimatePresence>
        <IntroLoadingScreen key="intro" />
      </AnimatePresence>
    )
  }

  if (!user) {
    return (
      <AnimatePresence mode="wait">
        <motion.div
          key="auth"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
        >
          <AuthScreen
            initialMode={hasAccounts() ? 'login' : 'register'}
            onLogin={login}
            onRegister={register}
            onGoogleLogin={googleLogin}
          />
        </motion.div>
      </AnimatePresence>
    )
  }

  return <PlantsApp key={user.id} userId={user.id} onLogout={logout} />
}
