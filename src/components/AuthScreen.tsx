import { Button, PasswordInput, TextInput } from '@carbon/react'
import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import type { FormEvent } from 'react'

type Mode = 'login' | 'register'

type Props = {
  initialMode: Mode
  onLogin: (email: string, password: string) => Promise<void>
  onRegister: (email: string, password: string) => Promise<void>
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function AuthScreen({ initialMode, onLogin, onRegister }: Props) {
  const [mode, setMode] = useState<Mode>(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const isRegister = mode === 'register'

  function switchMode() {
    setMode(isRegister ? 'login' : 'register')
    setPassword('')
    setConfirm('')
    setError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    const normalizedEmail = email.trim()
    if (!EMAIL_RE.test(normalizedEmail)) {
      setError('Введите корректный email')
      return
    }
    if (password.length < 8) {
      setError('Пароль должен быть не короче 8 символов')
      return
    }
    if (isRegister && password !== confirm) {
      setError('Пароли не совпадают')
      return
    }

    setBusy(true)
    try {
      if (isRegister) {
        await onRegister(normalizedEmail, password)
      } else {
        await onLogin(normalizedEmail, password)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось войти. Попробуйте ещё раз.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth">
      <motion.div
        className="auth__inner"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
      >
        <header className="auth__header">
          <motion.h1
            className="auth__title"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
          >
            График полива
          </motion.h1>
          <motion.p
            className="auth__subtitle"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25, delay: 0.05 }}
          >
            {isRegister
              ? 'Создайте локальный аккаунт — растения останутся в этом браузере.'
              : 'Войдите, чтобы вернуться к своим растениям.'}
          </motion.p>
        </header>

        <motion.form
          className="auth__form"
          noValidate
          onSubmit={handleSubmit}
          initial="hidden"
          animate="visible"
          variants={{
            hidden: { opacity: 0 },
            visible: {
              opacity: 1,
              transition: { staggerChildren: 0.08, delayChildren: 0.12 },
            },
          }}
        >
          <motion.div variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 300, damping: 24 } } }}>
            <TextInput
              id="auth-email"
              labelText="Email"
              type="email"
              autoComplete="email"
              autoFocus
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </motion.div>
          <motion.div variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 300, damping: 24 } } }}>
            <PasswordInput
              id="auth-password"
              labelText="Пароль"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              showPasswordLabel="Показать пароль"
              hidePasswordLabel="Скрыть пароль"
              tooltipPosition="left"
            />
          </motion.div>
          <AnimatePresence>
            {isRegister && (
              <motion.div
                variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 300, damping: 24 } } }}
                initial="hidden"
                animate="visible"
                exit="hidden"
              >
                <PasswordInput
                  id="auth-password-confirm"
                  labelText="Повторите пароль"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(event) => setConfirm(event.target.value)}
                  showPasswordLabel="Показать пароль"
                  hidePasswordLabel="Скрыть пароль"
                  tooltipPosition="left"
                />
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {error && (
              <motion.p
                className="auth__error"
                role="alert"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                {error}
              </motion.p>
            )}
          </AnimatePresence>

          <motion.div variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 300, damping: 24 } } }}>
            <Button type="submit" kind="primary" className="auth__submit" disabled={busy}>
              {isRegister ? 'Создать аккаунт' : 'Войти'}
            </Button>
          </motion.div>
        </motion.form>

        <motion.button
          type="button"
          className="auth__switch"
          onClick={switchMode}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.35 }}
        >
          {isRegister ? 'Уже есть аккаунт? Войти' : 'Нет аккаунта? Создать'}
        </motion.button>

        <motion.p
          className="auth__note"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          Данные и пароль хранятся только в этом браузере. Пароль — в виде PBKDF2-хеша.
        </motion.p>
      </motion.div>
    </main>
  )
}
