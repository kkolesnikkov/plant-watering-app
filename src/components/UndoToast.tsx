import { useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

type Props = {
  message: string
  onUndo: () => void
  onDismiss: () => void
  duration?: number
}

export function UndoToast({ message, onUndo, onDismiss, duration = 5000 }: Props) {
  const dismissRef = useRef(onDismiss)

  useEffect(() => {
    dismissRef.current = onDismiss
  }, [onDismiss])

  useEffect(() => {
    const timer = window.setTimeout(() => dismissRef.current(), duration)
    return () => window.clearTimeout(timer)
  }, [duration, message])

  return (
    <AnimatePresence>
      <motion.div
        className="undo-toast"
        role="status"
        aria-live="polite"
        aria-atomic="true"
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 30, scale: 0.95 }}
        transition={{ type: 'spring' as const, stiffness: 400, damping: 25 }}
      >
        <span className="undo-toast__text">{message}</span>
        <button type="button" className="undo-toast__button" onClick={onUndo}>
          Отменить
        </button>
      </motion.div>
    </AnimatePresence>
  )
}
