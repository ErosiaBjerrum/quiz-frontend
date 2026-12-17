import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { rewriteLegacyHashRoute } from './legacyHashRoute.js'
import './index.css'
import App from './App.jsx'

rewriteLegacyHashRoute(window)
window.addEventListener('popstate', () => rewriteLegacyHashRoute(window))

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <div className="screen-area">
        <App />
      </div>
    </BrowserRouter>
  </StrictMode>,
)
