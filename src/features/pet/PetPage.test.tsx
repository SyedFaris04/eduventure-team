import { beforeAll, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { initI18n } from '../../i18n'
import { PetView } from './PetPage'
import type { Pet } from './petRules'
import type { MyPets } from './usePet'
import { personalityOf } from './personality'

const pet = (p: Partial<Pet>): Pet => ({ species: 'kancil', name: 'comel', stage: 'baby', form: null, points: 0, branches: { science: 0, maths: 0, technology: 0, language: 0 }, look: {}, ...p })
const view = (props: Partial<React.ComponentProps<typeof PetView>>) => {
  const all = { level: 1, gold: 0, pet: null, owned: new Set<string>(), busy: false, onHatch: vi.fn(), onEvolve: vi.fn(), onDress: vi.fn(), ...props }
  render(
    <MemoryRouter>
      <PetView {...all} />
    </MemoryRouter>,
  )
  return all
}

const collection = { may_type: true, resting: [{ species: 'harimau', name: 'Raja Kecil', stage: 'young', form: null, look: {}, points: 120 }] } as MyPets

describe('PetView', () => {
  beforeAll(async () => {
    await initI18n()
  })

  it('PetPage shows the egg lock at level 1', () => {
    view({ level: 1 })
    expect(screen.getByText('Reach level 2 to hatch your egg')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /hatch/i })).toBeNull()
  })

  it('hatches the chosen egg with the chosen name', () => {
    const v = view({ level: 2 })
    expect(screen.getAllByRole('button', { pressed: false }).length + screen.getAllByRole('button', { pressed: true }).length).toBe(3)
    fireEvent.click(screen.getByRole('button', { name: /beruang/i }))
    fireEvent.change(screen.getByRole('combobox', { name: /name/i }), { target: { value: 'mochi' } })
    fireEvent.click(screen.getByRole('button', { name: /hatch/i }))
    expect(v.onHatch).toHaveBeenCalledWith('beruang', 'mochi')
  })

  it('with the collection open there are six eggs, and a player of 13 or older may type the name', () => {
    const v = view({ level: 2, pets: { ...collection, resting: [] } })
    fireEvent.click(screen.getByRole('button', { name: /tiger/i }))
    const name = screen.getByRole('combobox', { name: /name/i })
    fireEvent.change(name, { target: { value: 'ab' } })
    fireEvent.click(screen.getByRole('button', { name: /hatch/i }))
    expect(v.onHatch).not.toHaveBeenCalled()
    fireEvent.change(name, { target: { value: 'Rimau Kecil' } })
    fireEvent.click(screen.getByRole('button', { name: /hatch/i }))
    expect(v.onHatch).toHaveBeenCalledWith('harimau', 'Rimau Kecil')
  })

  it('calls a pet that waits at home, and buys an egg only with enough gold', () => {
    const v = view({ level: 3, gold: 250, pet: pet({}), pets: collection, onSwitch: vi.fn(), onBuyEgg: vi.fn() })
    fireEvent.click(screen.getByRole('button', { name: 'Call Raja Kecil' }))
    expect(v.onSwitch).toHaveBeenCalledWith('harimau')
    fireEvent.click(screen.getByRole('button', { name: /cat: a new egg/i }))
    fireEvent.click(screen.getByRole('button', { name: /buy and hatch/i }))
    expect(v.onBuyEgg).toHaveBeenCalledWith('kucing', 'comel')
  })

  it('the egg waits when gold is short', () => {
    view({ level: 3, gold: 249, pet: pet({}), pets: collection })
    fireEvent.click(screen.getByRole('button', { name: /cat: a new egg/i }))
    expect((screen.getByRole('button', { name: /buy and hatch/i }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('renames the pet; without the collection there is no button that cannot work', () => {
    const v = view({ level: 3, pet: pet({}), pets: { ...collection, may_type: false }, onRename: vi.fn() })
    fireEvent.click(screen.getByRole('button', { name: 'Change name' }))
    fireEvent.change(screen.getByRole('combobox', { name: 'Name' }), { target: { value: 'rimba' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save name' }))
    expect(v.onRename).toHaveBeenCalledWith('rimba')
    cleanup()
    view({ level: 3, pet: pet({}) })
    for (const name of ['Change name', 'Skins']) expect(screen.queryByRole('button', { name }) ?? screen.queryByRole('link', { name })).toBeNull()
    expect(screen.queryByText('My pets')).toBeNull()
  })

  it("shows the pet's personality, and playing makes it say something in its own voice", () => {
    const p = pet({ hatched_at: '2026-11-20T03:00:00Z' })
    view({ level: 3, pet: p })
    const personality = personalityOf(p)
    const label = { curious: 'Curious', playful: 'Playful', brave: 'Brave', clever: 'Clever', calm: 'Calm' }[personality]
    expect(screen.getByText(new RegExp(label))).toBeTruthy()
    expect(screen.queryByRole('status')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    expect(screen.getByRole('status').textContent!.length).toBeGreaterThan(5)
  })

  it('keeps memories: when it hatched and grew, souvenirs found and its favourite subject', () => {
    view({ level: 6, souvenirs: [{ id: 1 } as never, { id: 2 } as never], pet: pet({ stage: 'young', hatched_at: '2026-11-20T03:00:00Z', evolved_at: '2026-11-25T03:00:00Z', branches: { science: 5, maths: 40, technology: 0, language: 3 } }) })
    const memories = screen.getByRole('list', { name: 'Memories' })
    expect(memories.textContent).toMatch(/Hatched on/)
    expect(memories.textContent).toMatch(/Grew up on/)
    expect(memories.textContent).toMatch(/Souvenirs found: 2/)
    expect(memories.textContent).toMatch(/Favourite subject: Maths/)
  })

  it('shows what evolving still needs', () => {
    view({ level: 3, gold: 20, pet: pet({ points: 40 }) })
    expect(screen.getByText('40 / 100 pet points')).toBeTruthy()
    expect((screen.getByRole('button', { name: /evolve/i }) as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getAllByRole('listitem').filter((li) => li.dataset.ok === 'false')).toHaveLength(3)
  })

  it('evolves when every gate is met', () => {
    const v = view({ level: 5, gold: 60, pet: pet({ points: 100 }) })
    const button = screen.getByRole('button', { name: /evolve/i }) as HTMLButtonElement
    expect(button.disabled).toBe(false)
    fireEvent.click(button)
    expect(v.onEvolve).toHaveBeenCalled()
  })

  it('shows the subject bars and the form the pet is heading for', () => {
    view({ level: 6, pet: pet({ stage: 'young', points: 150, branches: { science: 10, maths: 60, technology: 5, language: 5 } }) })
    expect(screen.getByText('Heading for: Maths form')).toBeTruthy()
    expect(screen.getAllByRole('progressbar').length).toBeGreaterThanOrEqual(5)
  })

  it('dresses the pet with owned items only', () => {
    const v = view({ level: 3, pet: pet({ look: { neck: 'pet_bell' } }), owned: new Set(['pet_bell', 'pet_flower', 'wizard_hat']) })
    fireEvent.click(screen.getByRole('button', { name: /wear flower crown/i }))
    expect(v.onDress).toHaveBeenCalledWith('hat', 'pet_flower')
    fireEvent.click(screen.getByRole('button', { name: /take off bell collar/i }))
    expect(v.onDress).toHaveBeenLastCalledWith('neck', null)
    expect(screen.queryByText(/wizard hat/i)).toBeNull()
  })
})
