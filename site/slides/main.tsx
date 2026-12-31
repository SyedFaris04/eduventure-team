import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import '@fontsource/fredoka/600.css'
import '@fontsource/fredoka/700.css'
import '@fontsource/nunito/400.css'
import '@fontsource/nunito/700.css'
import './deck.css'
import { duels } from '../../src/i18n/locales/en.json'
import { Deck } from './Deck'
import { Presenter } from './Presenter'

// The arena's own words ("Hit!", "K.O.") are the game's; the slides are in English.
void i18n.use(initReactI18next).init({ lng: 'en', resources: { en: { translation: { duels } } }, interpolation: { escapeValue: false } })

createRoot(document.getElementById('root')!).render(<StrictMode>{new URLSearchParams(location.search).has('presenter') ? <Presenter /> : <Deck />}</StrictMode>)
