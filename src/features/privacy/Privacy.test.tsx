import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { i18n, initI18n } from '../../i18n'
import { PrivacyPage } from './PrivacyPage'
import { privacyText } from './privacyText'

const show = () => render(<MemoryRouter><PrivacyPage /></MemoryRouter>)

describe('Privacy page', () => {
  beforeAll(async () => {
    await initI18n()
  })
  afterEach(() => i18n.changeLanguage('en'))

  it('says what is kept, what never happens and where it is stored, in plain English', () => {
    show()
    expect(screen.getByRole('heading', { level: 1, name: 'Privacy' })).toBeTruthy()
    expect(screen.getByText(/No adverts, no tracking/)).toBeTruthy()
    expect(screen.getByText(/Supabase in Tokyo, Japan.*Cloudflare/)).toBeTruthy()
    expect(screen.getByText(/being set up before the public launch/)).toBeTruthy() // no contact chosen yet: said plainly
    expect(screen.getByRole('link', { name: /Back/ })).toBeTruthy()
  })

  it('shows Malay to Malay players, and English in the other languages until it is checked', async () => {
    await i18n.changeLanguage('ms')
    show()
    expect(screen.getByRole('heading', { level: 1, name: 'Privasi' })).toBeTruthy()
    expect(screen.getByText(/Tiada iklan/)).toBeTruthy()
    expect(privacyText('ar').title).toBe('Privacy')
  })

  it('keeps the English and Malay notices in step, section for section and line for line', () => {
    const shape = (lang: string) => privacyText(lang).sections.map((s) => s.items.length)
    expect(shape('ms')).toEqual(shape('en'))
  })
})
