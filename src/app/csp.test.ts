import { expect, it } from 'vitest'
import { policy } from '../../vite.csp.ts'

it('lets the pages run only their own scripts and reach only our own services', () => {
  const rules = policy(['https://team.supabase.co', 'https://api.example.workers.dev/', 'wss://rooms.example.dev', undefined, '']).split('; ')
  expect(rules).toContain("script-src 'self'")
  expect(rules).toContain("object-src 'none'")
  expect(rules).toContain("connect-src 'self' data: blob: https://team.supabase.co https://api.example.workers.dev wss://rooms.example.dev wss://team.supabase.co wss://api.example.workers.dev")
})
