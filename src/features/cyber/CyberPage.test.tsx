import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeAll, expect, it, vi } from 'vitest'
import { initI18n } from '../../i18n'
import { CyberPage } from './CyberPage'

vi.mock('./api', async (load) => ({ ...(await load<typeof import('./api')>()), cyberConnected: false }))

beforeAll(() => initI18n())

it('says so when no API address is set, instead of showing empty missions', () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <CyberPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  expect(screen.getByText(/connected/i)).toBeInTheDocument()
  expect(screen.queryByText('Start mission')).not.toBeInTheDocument()
})
