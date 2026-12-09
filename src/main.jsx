import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Link } from 'react-router'
import './index.css'
import App from './App.jsx'
import logo from './assets/quiz-hero.jpg'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HashRouter>
      <header className="site-header">
        <Link to="/">
          <img className="site-logo" src={logo} alt="BornQuiz – forside" width="256" height="85" />
        </Link>
      </header>
      <div className="screen-area">
        <App />
      </div>
    </HashRouter>
  </StrictMode>,
)
