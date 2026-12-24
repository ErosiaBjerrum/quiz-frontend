import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { rewriteLegacyHashRoute } from './legacyHashRoute.js'
import './index.css'
import { ApplicationScreen } from './App.jsx'
import ThemeProvider from './theme/ThemeProvider.jsx'

rewriteLegacyHashRoute(window)
window.addEventListener('popstate', () => rewriteLegacyHashRoute(window))

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <ApplicationScreen />
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>,
)
