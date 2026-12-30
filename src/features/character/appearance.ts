import { CATALOGUE } from '../shop/catalogue'

/** Every customizable part and its free values. Values are short ids or lowercase hex (the database checks this shape). */
export const APPEARANCE_OPTIONS = {
  body: ['a', 'b', 'c'],
  skin: ['#ffe0c4', '#f7d0ae', '#eab894', '#d9a074', '#c08356', '#9c6440', '#7b4a2e', '#5a3521'],
  hairStyle: ['spiky', 'short', 'bob', 'long', 'ponytail', 'buns', 'curly', 'afro', 'braid', 'buzz', 'hijab', 'twin_tails', 'side_swept', 'wavy', 'hijab_pin'],
  hairColour: ['#2b1d14', '#4a2f1d', '#6b3e22', '#a0612f', '#d9a35b', '#f2d38a', '#c94f3d', '#8a8f99', '#f4f1ea', '#6c8ce0', '#e88fb4', '#7cc04a', '#3f5fd0', '#8a55d0', '#2fb0a6'],
  eyes: ['round', 'happy', 'sparkle', 'sleepy', 'determined'],
  face: ['smile', 'grin', 'calm', 'surprised', 'cheeky'],
  top: ['tunic_green', 'vest_blue', 'hoodie_orange', 'robe_purple', 'dress_pink', 'scarf_red', 'baju_melayu', 'baju_kurung', 'jersey_tiger', 'cyber_jacket', 'varsity_jacket'],
  bottom: ['shorts_brown', 'trousers_dark', 'skirt_red', 'leggings_blue', 'jeans', 'joggers_grey', 'kain_batik', 'cyber_pants'],
  shoes: ['boots_brown', 'sneakers_red', 'sandals', 'boots_black', 'high_tops', 'cyber_boots', 'bunny_slippers'],
  accessory: ['none', 'flower', 'glasses', 'grad_cap', 'headband', 'star_clip', 'songkok', 'cap_blue', 'headphones', 'cat_ears', 'goggles', 'sunglasses'],
  weapon: ['wooden_sword', 'short_bow', 'apprentice_staff', 'quill', 'neon_blade', 'star_hammer', 'vine_bow', 'moon_staff', 'spell_book'],
  backpack: ['none', 'satchel', 'explorer', 'book_bag', 'scroll_case', 'hero_cape', 'jet_pack', 'fairy_wings'],
} as const

type Options = typeof APPEARANCE_OPTIONS
export type AppearancePart = keyof Options
type ShopValue<K> = Extract<(typeof CATALOGUE)[number], { slot: K }>['id']
/** A slot holds a free value or a shop item for that slot (the database checks the player owns it). */
export type Appearance = { [K in AppearancePart]: Options[K][number] | ShopValue<K> }

export const PART_ORDER = Object.keys(APPEARANCE_OPTIONS) as AppearancePart[]

/** Shop item ids that can be worn in a slot. */
export const shopValues = (part: AppearancePart): string[] => CATALOGUE.filter((i) => i.slot === part).map((i) => i.id)

export const DEFAULT_APPEARANCE: Appearance = {
  body: 'a',
  skin: '#eab894',
  hairStyle: 'spiky',
  hairColour: '#4a2f1d',
  eyes: 'round',
  face: 'smile',
  top: 'scarf_red',
  bottom: 'trousers_dark',
  shoes: 'boots_brown',
  accessory: 'none',
  weapon: 'wooden_sword',
  backpack: 'explorer',
}

const pick = <T,>(list: readonly T[], rng: () => number) => list[Math.min(list.length - 1, Math.floor(rng() * list.length))]

export function randomAppearance(rng: () => number = Math.random): Appearance {
  return Object.fromEntries(PART_ORDER.map((part) => [part, pick(APPEARANCE_OPTIONS[part], rng)])) as Appearance
}

/** Anything not in the option lists (old saves, tampered data) falls back to the default for that part. */
export function sanitizeAppearance(input: Partial<Record<string, unknown>> | null | undefined): Appearance {
  return Object.fromEntries(
    PART_ORDER.map((part) => {
      const value = input?.[part]
      const allowed = [...(APPEARANCE_OPTIONS[part] as readonly unknown[]), ...shopValues(part)]
      return [part, allowed.includes(value) ? value : DEFAULT_APPEARANCE[part]]
    }),
  ) as Appearance
}
