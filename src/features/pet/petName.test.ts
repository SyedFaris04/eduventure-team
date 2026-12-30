import { describe, expect, it } from 'vitest'
import type { TFunction } from 'i18next'
import { petName, petNameProblem, toStored } from './petName'

const t = ((k: string) => ({ 'pet.names.coco': 'ココ', 'pet.names.si_pintar': 'Si Pintar' })[k] ?? k) as unknown as TFunction

describe('pet names', () => {
  it('shows listed names in the player’s language, and typed ones as they are', () => {
    expect(petName(t, 'si_pintar')).toBe('Si Pintar')
    expect(petName(t, 'Raja Kecil')).toBe('Raja Kecil')
    expect(petName(t, 'constructor')).toBe('constructor')
  })
  it('typing a listed name picks it, even a short one', () => {
    expect(toStored(t, ' ココ ')).toBe('coco')
    expect(petNameProblem('coco')).toBeNull()
    expect(toStored(t, 'Coco Boy')).toBe('Coco Boy')
  })
  it('refuses names the database would refuse', () => {
    expect(petNameProblem('Raja 2')).toBeNull()
    for (const bad of ['ab', 'a'.repeat(17), '<b>hi</b>', 'admin cat']) expect(petNameProblem(bad), bad).not.toBeNull()
  })
})
