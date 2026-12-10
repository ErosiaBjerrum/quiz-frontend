import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router'
import './index.css'
import App from './App.jsx'
import SiteHeader from './components/SiteHeader.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HashRouter>
      <SiteHeader />
      <div className="screen-area">
        <App />
      </div>
    </HashRouter>
  </StrictMode>,
)
