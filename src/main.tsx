import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Theme } from '@carbon/react'
import '@fontsource/inter/cyrillic-400.css'
import '@fontsource/inter/cyrillic-500.css'
import '@fontsource/inter/cyrillic-600.css'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-600.css'
import App from './App'
import './carbon.scss'
import './index.css'

const container = document.getElementById('root')
if (!container) throw new Error('Не найден элемент #root')

createRoot(container).render(
  <StrictMode>
    <Theme theme="g100">
      <App />
    </Theme>
  </StrictMode>,
)
