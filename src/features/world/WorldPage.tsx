import { usePresence } from '../friends/friendsApi'
import { DuelInvites } from '../duels/DuelInvites'
import { BreakReminder } from '../parents/BreakReminder'
import { usePlayClock } from '../parents/usePlayClock'
import { Suspense, useEffect } from 'react'
import { Link, useNavigate } from 'react-router'
import { useGame } from '../../game/store'
import { usePlace } from '../../game/placeStore'
import { useTranslation } from 'react-i18next'
import { House, PawPrint, Settings } from 'lucide-react'
import { buttonClasses } from '../../components/ui'
import { useSession } from '../authentication/useSession'
import { useMyCharacter, useProgression } from '../character/useCharacter'
import { useMyTitle } from '../character/TitlePicker'
import { usePet } from '../pet/usePet'
import { useReturning } from '../review/useReturning'
import { GameCanvas } from './GameCanvas'
import { Hud } from './Hud'
import { Minimap } from './Minimap'
import { InteractButton, Joystick } from './TouchControls'
import { DialogueBox } from './DialogueBox'
import { CoinBurst } from './CoinBurst'
import { JettyPanel } from './JettyPanel'
import { AreaBanner } from './AreaBanner'
import { BattlePanel } from '../battle/BattlePanel'
import { FinisherOverlay } from '../battle/FinisherOverlay'
import { BossPanel } from '../battle/BossPanel'
import { WorldSettings } from './WorldSettings'
import { ControlsEditor } from './ControlsEditor'
import { placed, useSpot } from './controls'
import { Slasher } from '../harvest/Slasher'
import { MaterialsBar } from '../harvest/MaterialsBar'
import { FestivalChip } from '../festival/FestivalChip'
import { EmoteBar } from '../multiplayer/EmoteBar'
import { PlayerCard } from '../multiplayer/PlayerCard'
import { RoomStatus } from '../multiplayer/RoomStatus'
import { sendEmote } from '../multiplayer/useRoom'
import { CraftPanel } from '../harvest/CraftPanel'
import { ProductionPanel } from '../production/ProductionPanel'
import { BoardPanel } from '../board/BoardPanel'
import { BuildPanel } from '../island/BuildPanel'
import { isPrivatePlace } from '../../game/places'
import { storySync, useStory, useStoryStore } from '../story/storyApi'
import { QuestTracker } from '../story/QuestTracker'
import { QuestReward } from '../story/QuestReward'
import { CoachTips } from '../tutorial/CoachTips'
import { VisitBanner } from '../visits/VisitBanner'
import { ChestOpener } from '../treasure/ChestOpener'
import { useAchievements } from '../journal/achievements'
import { AchievementToast, celebrate } from '../journal/AchievementToast'

export function WorldPage() {
  const { t } = useTranslation()
  const { session } = useSession()
  const uid = session?.user.id
  usePresence(uid) // friends see who is in the game
  const place = usePlace((s) => s.place)
  const visiting = usePlace((s) => s.visiting)
  const character = useMyCharacter(uid)
  const progression = useProgression(uid)
  const title = useMyTitle(uid)
  const pet = usePet(uid)
  const returning = useReturning(uid)
  const sessionMinutes = usePlayClock(uid)
  const settingsOpen = useGame((s) => s.settings)
  const setSettingsOpen = (open: boolean) => useGame.setState({ settings: open })
  const navigate = useNavigate()
  const hq = useGame((s) => s.hq)
  const home = placed('home', useSpot('home'), 'end-3 top-3')
  const gear = placed('settings', useSpot('settings'), 'end-3 top-16 short:top-[3.6rem]')
  const petButton = placed('pet', useSpot('pet'), 'end-3 top-[7.25rem] short:top-[6.4rem]')
  const emoteSpot = useSpot('emote')
  const emote = placed('emote', emoteSpot, 'end-[4.25rem] top-3 short:end-16')
  useStory(uid)
  useAchievements(uid, celebrate) // battles refresh it; anything newly earned pops up here

  // Arriving where the story sends the player (Pak Hamid's boat) finishes that step: the server can't see the trip.
  const step = useStoryStore((s) => s.state?.quest?.steps[s.state.quest.step - 1])
  useEffect(() => {
    if (step?.kind === 'sail' && step.target === place) void storySync('sail', place).catch(() => undefined)
  }, [step, place])

  // A cyber coach opens Cyber HQ; remember the spot, so coming back to the world returns to the door.
  useEffect(() => {
    if (!hq) return
    const p = useGame.getState().player
    usePlace.setState({ resumeAt: { x: Math.floor(p.x), y: Math.floor(p.y) } })
    useGame.setState({ hq: false })
    navigate('/cyber')
  }, [hq, navigate])

  return (
    <main className="fixed inset-0 overflow-hidden bg-[#5fb3d9] select-none">
      {character.data && <GameCanvas hero={character.data.appearance} pet={pet.data} returning={returning.data} />}
      {/* Overlays ignore pointer events except on their own controls, so taps reach the map. */}
      <div className="safe-inset pointer-events-none absolute">
        {/* The player card with the materials stacked under it, so they never overlap whatever the card's height. */}
        <div className="absolute start-3 top-3 z-10 flex flex-col items-start gap-1.5">
          {character.data && <Hud character={character.data} xp={progression.data?.xp ?? 0} gold={progression.data?.gold ?? 0} title={title.data} />}
          <QuestTracker />
          <MaterialsBar />
          <FestivalChip />
          <RoomStatus />
        </div>
        {/* These four, the map, the joystick and the action button go where the player put them (decision #79). */}
        <Link to="/home" aria-label={t('world.home')} {...home.props} className={buttonClasses('secondary', 'md', `pointer-events-auto absolute z-10 px-3! short:px-2.5! ${home.cls}`)}>
          <House size={20} aria-hidden />
        </Link>
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          aria-label={t('settings.open')}
          title={t('settings.open')}
          {...gear.props}
          className={buttonClasses('secondary', 'md', `pointer-events-auto absolute z-10 px-3! short:px-2.5! ${gear.cls}`)}
        >
          <Settings size={20} aria-hidden />
        </button>
        <Link to="/pet" aria-label={t('pet.open')} title={t('pet.open')} {...petButton.props} className={buttonClasses('secondary', 'md', `pointer-events-auto absolute z-10 px-3! short:px-2.5! ${petButton.cls}`)}>
          <PawPrint size={20} aria-hidden />
        </Link>
        {/* By default beside Home, not under the right-hand column, where the map sits on phones. */}
        <div {...emote.props} className={`absolute z-20 ${emote.cls}`}>
          <EmoteBar onEmote={sendEmote} up={(emoteSpot?.y ?? 0) > 0.5} align={emoteSpot && (emoteSpot.x < 0.5 ? 'left' : 'right')} />
        </div>
        <Suspense fallback={null}>
          <Minimap />
        </Suspense>
        <Joystick />
        <InteractButton />
        <DialogueBox playerName={character.data?.name ?? ''} />
        <AreaBanner />
        {!visiting && <CoachTips />} {/* they share the top of the screen with the visit banner */}
        <JettyPanel returning={returning.data} />
        <BattlePanel />
        <FinisherOverlay />
        <BossPanel />
        <Slasher />
        {/* A visitor can't build on a friend's island (decision #67); the server only ever lets players change their own. */}
        {isPrivatePlace(place) && !visiting && <BuildPanel />}
        <VisitBanner />
        <ChestOpener />
        <CraftPanel />
        <ProductionPanel />
        <DuelInvites />
        <BoardPanel />
        <CoinBurst />
        <QuestReward />
        <AchievementToast />
        <PlayerCard />
        <BreakReminder minutes={sessionMinutes} />
        {settingsOpen && <WorldSettings onClose={() => setSettingsOpen(false)} />}
        <ControlsEditor />
      </div>
    </main>
  )
}
