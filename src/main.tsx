import './lib/installPrompt'
import './lib/errorReporting'
import { installPlayful } from './lib/playful'
import CelebrationHost from './components/playful/CelebrationHost'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import App from './App.tsx'
import './index.css'

// Animations ludiques : explosions d'emoji déclaratives (data-burst).
installPlayful()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <CelebrationHost />
  </StrictMode>,
)

// PWA : enregistrement du service worker (uniquement en production).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.error('Échec de l’enregistrement du service worker :', error)
    })
  })
}
