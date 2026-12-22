import type { Appearance } from '../features/character/appearance'
import type { NpcId } from './map'

/** Villagers use the same character renderer as players, so swapping in real art later stays one place. */
export const NPCS: Record<NpcId, { appearance: Appearance; pages: number }> = {
  elder: {
    pages: 4,
    appearance: {
      body: 'b',
      skin: '#c08356',
      hairStyle: 'buzz',
      hairColour: '#f4f1ea',
      eyes: 'happy',
      face: 'smile',
      top: 'robe_purple',
      bottom: 'trousers_dark',
      shoes: 'boots_brown',
      accessory: 'glasses',
      weapon: 'apprentice_staff',
      backpack: 'none',
    },
  },
  shopkeeper: {
    pages: 2,
    appearance: {
      body: 'a',
      skin: '#f7d0ae',
      hairStyle: 'buns',
      hairColour: '#a0612f',
      eyes: 'sparkle',
      face: 'grin',
      top: 'hoodie_orange',
      bottom: 'skirt_red',
      shoes: 'sneakers_red',
      accessory: 'flower',
      weapon: 'quill',
      backpack: 'satchel',
    },
  },
  // Pak Hamid at the jetty: talking to him opens the list of places to sail to.
  boatman: {
    pages: 1,
    appearance: {
      body: 'c',
      skin: '#9c6440',
      hairStyle: 'short',
      hairColour: '#2b1d14',
      eyes: 'happy',
      face: 'smile',
      top: 'vest_blue',
      bottom: 'trousers_dark',
      shoes: 'sandals',
      accessory: 'headband',
      weapon: 'quill',
      backpack: 'none',
    },
  },
  // Cikgu Byte, the cyber coach in Technology City: talking opens Cyber HQ.
  teacher: {
    pages: 1,
    appearance: {
      body: 'b',
      skin: '#d9a074',
      hairStyle: 'buzz',
      hairColour: '#6c8ce0',
      eyes: 'round',
      face: 'smile',
      top: 'robe_purple',
      bottom: 'trousers_dark',
      shoes: 'boots_black',
      accessory: 'glasses',
      weapon: 'quill',
      backpack: 'none',
    },
  },
  // Dr. Aisyah, the field scientist at Science Island's research station (story chapter two).
  scientist: {
    pages: 2,
    appearance: {
      body: 'a',
      skin: '#7b4a2e',
      hairStyle: 'hijab',
      hairColour: '#7cc04a',
      eyes: 'round',
      face: 'smile',
      top: 'scholar_coat',
      bottom: 'trousers_dark',
      shoes: 'boots_brown',
      accessory: 'glasses',
      weapon: 'quill',
      backpack: 'satchel',
    },
  },
  // Sifu Mei, the abacus master of the Mathematics Mountains (story chapter three).
  mathematician: {
    pages: 2,
    appearance: { body: 'a', skin: '#f7d0ae', hairStyle: 'buns', hairColour: '#8a8f99', eyes: 'happy', face: 'smile', top: 'robe_purple', bottom: 'trousers_dark', shoes: 'sandals', accessory: 'glasses', weapon: 'quill', backpack: 'none' },
  },
  // Dr. Arjun, the engineer of Technology City (story chapter four).
  engineer: {
    pages: 2,
    appearance: { body: 'c', skin: '#7b4a2e', hairStyle: 'short', hairColour: '#2b1d14', eyes: 'round', face: 'grin', top: 'vest_blue', bottom: 'trousers_dark', shoes: 'boots_black', accessory: 'headband', weapon: 'quill', backpack: 'satchel' },
  },
  // Tok Pujangga, the storyteller of the Language Kingdom (story chapter five).
  poet: {
    pages: 2,
    appearance: { body: 'b', skin: '#c08356', hairStyle: 'buzz', hairColour: '#f4f1ea', eyes: 'happy', face: 'smile', top: 'scholar_coat', bottom: 'trousers_dark', shoes: 'sandals', accessory: 'headband', weapon: 'quill', backpack: 'book_bag' },
  },
  // Cikgu Lina, the cyber coach in the Language Kingdom: talking opens Cyber HQ.
  linguist: {
    pages: 1,
    appearance: {
      body: 'a',
      skin: '#d9a074',
      hairStyle: 'hijab',
      hairColour: '#6c8ce0',
      eyes: 'happy',
      face: 'smile',
      top: 'dress_pink',
      bottom: 'skirt_red',
      shoes: 'sandals',
      accessory: 'glasses',
      weapon: 'quill',
      backpack: 'book_bag',
    },
  },
}
