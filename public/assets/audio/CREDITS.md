# Audio credits

Every recorded sound here is **CC0 (public domain)**, or **our own work**: free to use, change and sell, with no credit required.
We credit the authors anyway, with thanks. Each file was levelled (music to -16 LUFS, effects to a -6 dB peak) and converted to MP3.
To swap one, keep its file name (or edit `manifest.json`); a sound missing from the manifest falls back to the code version.

## Music

| File | Track | Author | Source | Licence |
|---|---|---|---|---|
| music-study.mp3 | Cozy Puzzle In-Game 2 | MintoDog | https://opengameart.org/content/cozy-puzzle-in-game-2 | CC0 |
| music-kampung.mp3 | Town Theme RPG | cynicmusic | https://opengameart.org/content/town-theme-rpg | CC0 |
| music-rainforest.mp3 | Plains Stage | MintoDog | https://opengameart.org/content/plains-stage | CC0 |
| music-alpine.mp3 | Hush Hamlet (loop) | Zane Little Music | https://opengameart.org/content/hush-hamlet | CC0 |
| music-tech.mp3 | Cool City | MintoDog | https://opengameart.org/content/cool-city | CC0 |
| music-kingdom.mp3 | Fairy Adventure | MintoDog | https://opengameart.org/content/fairy-adventure | CC0 |
| music-cozy.mp3 | Apple Cider (loop), from Apple Cider Juiced! | Zane Little Music | https://opengameart.org/content/apple-cider-juiced | CC0 |
| music-title.mp3 | Magic Puzzle Title | MintoDog | https://opengameart.org/content/magic-puzzle-title | CC0 |
| music-home.mp3 | Cozy Puzzle Title | MintoDog | https://opengameart.org/content/cozy-puzzle-title | CC0 |
| music-shop.mp3 | Urban Shop | MintoDog | https://opengameart.org/content/urban-shop | CC0 |
| music-pet.mp3 | Cozy Puzzle In-Game 3 | MintoDog | https://opengameart.org/content/cozy-puzzle-in-game-3 | CC0 |
| music-cyber.mp3 | Sci-fi Puzzle Stage Select | MintoDog | https://opengameart.org/content/sci-fi-puzzle-stage-select | CC0 |
| music-mission.mp3 | Sci-fi Puzzle In-Game 3 | MintoDog | https://opengameart.org/content/sci-fi-puzzle-in-game-3 | CC0 |
| music-battle.mp3 | Fairy Battles | MintoDog | https://opengameart.org/content/fairy-battles | CC0 |
| music-boss.mp3 | Fairy Boss Battles | MintoDog | https://opengameart.org/content/fairy-boss-battles | CC0 |
| music-arena.mp3 | Hope (Orchestral battle music) | MintoDog | https://opengameart.org/content/hopeorchestral-battle-music | CC0 |
| music-duel.mp3 | Battle Theme A (cut to loop) | cynicmusic | https://opengameart.org/content/battle-theme-a | CC0 |
| music-holiday.mp3 | Children's March Theme | CleytonKauffman | https://opengameart.org/content/childrens-march-theme | CC0 |
| music-cny.mp3 | Chinese New Year | Fastapper | `art/music.py` | Our own |
| music-raya.mp3 | Hari Raya | Fastapper | `art/music.py` | Our own |
| music-merdeka.mp3 | Merdeka | Fastapper | `art/music.py` | Our own |
| music-deepavali.mp3 | Deepavali | Fastapper | `art/music.py` | Our own |

The four festival tunes are original: they are not traditional or existing songs, and the Merdeka march is not the national anthem.

## The sound of a place

Each is a 24-second loop cut from the recording, with 0.1 s more at each end (see `setAmbience` in `src/audio/engine.ts`).

| File | Recording | Author | Source | Licence |
|---|---|---|---|---|
| amb-crowd.mp3 | Crowd Shouting/Speaking Ambience (blurred into a murmur, so no words are heard) | StarNinjas | https://opengameart.org/content/crowd-shoutingspeaking-ambience | CC0 |
| amb-rain.mp3 | Rain (loopable) | Ylmir | https://opengameart.org/content/rain-loopable | CC0 |
| amb-birds.mp3 | Ambient Bird Sounds | isaiah658 | https://opengameart.org/content/ambient-bird-sounds | CC0 |
| amb-river.mp3 | Park ambiences (river) | Thimras | https://opengameart.org/content/park-ambiences | CC0 |
| amb-wind.mp3 | Park ambiences (wind) | Thimras | https://opengameart.org/content/park-ambiences | CC0 |

## Sound effects

All by Kenney (www.kenney.nl), CC0, from the packs on OpenGameArt, except `sfx-crowd.mp3` (the arena's cheer), mixed from the crowd
above and "Applause in a large hall or church" by eXpl0it3r (https://opengameart.org/content/applause-in-a-large-hall-or-church, CC0).

| File | Original | Pack |
|---|---|---|
| sfx-tap.mp3 | select_001.ogg | Interface Sounds — https://opengameart.org/content/interface-sounds |
| sfx-correct.mp3 | confirmation_001.ogg | Interface Sounds |
| sfx-wrong.mp3 | bong_001.ogg | Interface Sounds |
| sfx-hop.mp3 | pluck_001.ogg | Interface Sounds |
| sfx-coin.mp3 | handleCoins.ogg | RPG Sound Pack — https://opengameart.org/content/50-rpg-sound-effects |
| sfx-buy.mp3 | handleCoins2.ogg | RPG Sound Pack |
| sfx-step.mp3 | footstep00.ogg | RPG Sound Pack |
| sfx-chop.mp3 | chop.ogg | RPG Sound Pack |
| sfx-clink.mp3 | chips-collide-1.ogg | Casino Audio — https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips |
| sfx-victory.mp3 | jingles_STEEL02.ogg | Music Jingles — https://opengameart.org/content/85-short-music-jingles |
| sfx-levelup.mp3 | jingles_PIZZA07.ogg | Music Jingles |
| sfx-mission.mp3 | jingles_PIZZA04.ogg | Music Jingles |
| sfx-lesson.mp3 | jingles_STEEL09.ogg | Music Jingles |

The defeat, splash, chirp and sparkle effects are made in code (`src/audio/sfx.ts`).
