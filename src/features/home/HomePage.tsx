import { withBase } from '../../app/base'
import { FriendsLink } from '../friends/FriendsLink'
import { DuelInvites } from '../duels/DuelInvites'
import { usePresence } from '../friends/friendsApi'
import { AdventureSlot } from '../pet/AdventureCard'
import { ClassesSlot } from '../teacher/MyClassesCard'
import { ParentCardSlot } from '../parents/ParentCardSlot'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { BarChart3, BookMarked, BookOpen, ClipboardCheck, Coins, Globe2, GraduationCap, LogOut, PawPrint, Pencil, ShieldCheck, ShoppingBag, Sparkles, Star, Swords, Volume2, VolumeX } from 'lucide-react'
import { useMyRoles } from '../admin/review'
import { MissionsPanel } from '../missions/MissionsPanel'
import { TitlePicker, useMyTitle } from '../character/TitlePicker'
import { Button, buttonClasses, Modal, Panel } from '../../components/ui'
import { GuestUpgrade } from './GuestUpgrade'
import { HomeLobby } from './HomeLobby'
import { FeedbackButton } from '../feedback/FeedbackButton'
import { PrivacyLink } from '../privacy/PrivacyLink'
import { NextQuest } from '../story/NextQuest'
import { useStory } from '../story/storyApi'
import { useAchievements } from '../journal/achievements'
import { AchievementToast, celebrate } from '../journal/AchievementToast'
import { useShortScreen } from '../../app/useShortScreen'
import { LanguagePicker } from '../../i18n/LanguagePicker'
import { SceneBackdrop } from '../landing/SceneBackdrop'
import { signOut } from '../authentication/authActions'
import { ageBandFromBirthYear } from '../authentication/ageBand'
import { useSession } from '../authentication/useSession'
import { useMyAcademicProfile, useMyProfile, useReferenceData } from '../onboarding/useReferenceData'
import { Snapshot } from '../../world3d/SnapshotImage'
import { useMyCharacter, useProgression } from '../character/useCharacter'
import { getSoundEnabled, playChime, setSoundEnabled } from '../loading/sound'

export function HomePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { session } = useSession()
  const uid = session?.user.id
  usePresence(uid) // friends see who is in the game
  const character = useMyCharacter(uid)
  const progression = useProgression(uid)
  const title = useMyTitle(uid)
  const academic = useMyAcademicProfile(uid)
  const profile = useMyProfile(uid)
  const ref = useReferenceData()
  const roles = useMyRoles(uid)
  const [soundOn, setSoundOn] = useState(getSoundEnabled)
  const [confirmSignOut, setConfirmSignOut] = useState(false)
  const short = useShortScreen()
  useStory(uid) // the next quest on Home, and story titles in the title picker
  useAchievements(uid, celebrate)

  const isGuest = session?.user.is_anonymous ?? false
  const under13 = profile.data?.birth_year != null && ageBandFromBirthYear(profile.data.birth_year) === 'under13'
  const curriculum = ref.data?.curricula.find((c) => c.id === academic.data?.curriculum_id)
  const grade = ref.data?.grades.find((g) => g.id === academic.data?.grade_id)

  const learningProfile = (
    <Panel title={t('home.learningProfile')} className="flex flex-col gap-2">
      {academic.data && (
        <>
          <p className="flex items-center gap-2 font-semibold">
            <BookOpen size={18} className="shrink-0 text-grass-dark" aria-hidden />
            {t(`levels.${academic.data.level_id}.name`)}
          </p>
          <p className="text-sm text-ink/80">
            {curriculum?.id === 'international' ? t('onboarding.international') : curriculum?.name}
            {grade ? ` · ${grade.name}` : ''}
          </p>
          <p className="text-sm text-ink/80">{t('home.subjects', { count: academic.data.subject_ids.length })}</p>
        </>
      )}
      <Link to="/settings/academic" className="self-start text-sm font-bold text-water-dark underline">
        {t('home.change')}
      </Link>
    </Panel>
  )
  const toggleSound = () => {
    setSoundEnabled(!soundOn)
    setSoundOn(!soundOn)
    if (!soundOn) playChime('tap')
  }

  async function doSignOut() {
    await signOut()
    queryClient.clear()
    navigate('/welcome', { replace: true })
  }

  const signOutModal = (
    <Modal open={confirmSignOut} onClose={() => setConfirmSignOut(false)} title={t('home.signOutGuestTitle')}>
      <p>{t('home.signOutGuestBody')}</p>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={() => setConfirmSignOut(false)}>
          {t('home.cancel')}
        </Button>
        <Button onClick={() => void doSignOut()}>{t('home.signOutAnyway')}</Button>
      </div>
    </Modal>
  )

  // A phone held sideways gets the game lobby: everything on one screen, panels open on tap.
  if (short)
    return (
      <>
        <HomeLobby
          uid={uid}
          name={character.data?.name ?? ''}
          appearance={character.data?.appearance}
          xp={progression.data?.xp}
          gold={progression.data?.gold}
          title={title.data ?? null}
          isGuest={isGuest}
          under13={under13}
          canTeach={Boolean(session && !session.user.is_anonymous)}
          isReviewer={Boolean(roles.data && roles.data.length > 0)}
          profile={learningProfile}
          soundOn={soundOn}
          onSound={toggleSound}
          onSignOut={() => (isGuest ? setConfirmSignOut(true) : void doSignOut())}
        />
        {signOutModal}
        <AchievementToast />
        <DuelInvites />
      </>
    )

  return (
    <main className="relative min-h-dvh">
      <SceneBackdrop />
      <div className="relative mx-auto flex max-w-5xl flex-col gap-5 px-4 pt-4 pb-10">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 font-display text-3xl font-bold">
            <img src={withBase('/branding/logo/eduventure-symbol.svg')} alt="" width={36} height={36} className="size-9 shrink-0" />
            <span className="title-outline bg-gradient-to-b from-[#fff1a8] via-gold to-[#ef9b2f] bg-clip-text text-transparent">{t('common.appName').toUpperCase()}</span>
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <FeedbackButton />
            <LanguagePicker />
            <Button
              variant="secondary"
              aria-pressed={soundOn}
              aria-label={t('common.sound')}
              onClick={toggleSound}
              className="px-3!"
            >
              {soundOn ? <Volume2 size={18} aria-hidden /> : <VolumeX size={18} aria-hidden />}
            </Button>
            <Button variant="secondary" onClick={() => (isGuest ? setConfirmSignOut(true) : void doSignOut())}>
              <LogOut size={18} className="rtl:rotate-180" aria-hidden /> {t('home.signOut')}
            </Button>
          </div>
        </header>

        <h1 className="text-center font-display text-3xl font-bold text-wood-dark md:text-start short:text-xl">{t('home.welcome', { name: character.data?.name ?? '' })}</h1>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] short:grid-cols-2 short:gap-3">
          <Panel title={t('home.yourHero')} className="flex flex-col items-center gap-3 md:self-start">
            {character.data && (
              <Snapshot subject={{ kind: 'hero', appearance: character.data.appearance }} px={220} alt={t('character.previewAlt', { name: character.data.name })} className="hero-bob w-[min(60vw,200px)]" />
            )}
            <p className="font-display text-2xl font-semibold">{character.data?.name}</p>
            {uid && progression.data && <TitlePicker uid={uid} level={progression.data.level} current={title.data ?? null} />}
            <Link to="/character" className={buttonClasses('secondary', 'md')}>
              <Pencil size={18} aria-hidden /> {t('home.editHero')}
            </Link>
            {/* The main action sits right under the hero so it is always near the top. */}
            <Link to="/world" className={buttonClasses('primary', 'lg', 'w-full short:order-first')}>
              <Globe2 size={22} aria-hidden /> {t('home.enterWorld')}
            </Link>
            <div className="grid w-full grid-cols-2 gap-2">
              <Link to="/library" className={buttonClasses('secondary', 'md', 'w-full')}>
                <BookOpen size={18} aria-hidden /> {t('home.library')}
              </Link>
              <Link to="/learning" className={buttonClasses('secondary', 'md', 'w-full')}>
                <BarChart3 size={18} aria-hidden /> {t('learning.open')}
              </Link>
              <Link to="/journal" className={buttonClasses('secondary', 'md', 'w-full')}>
                <BookMarked size={18} aria-hidden /> {t('journal.open')}
              </Link>
              <Link to="/shop" className={buttonClasses('secondary', 'md', 'w-full')}>
                <ShoppingBag size={18} aria-hidden /> {t('home.shop')}
              </Link>
              <FriendsLink uid={uid} size={18} className={buttonClasses('secondary', 'md', 'w-full')} />
              <Link to="/arena" className={buttonClasses('secondary', 'md', 'w-full')}>
                <Swords size={18} aria-hidden /> {t('duels.arena')}
              </Link>
              {session && !session.user.is_anonymous && (
                <Link to="/teacher" className={buttonClasses('secondary', 'md', 'w-full')}>
                  <GraduationCap size={18} aria-hidden /> {t('teacher.title')}
                </Link>
              )}
              <Link to="/pet" className={buttonClasses('secondary', 'md', 'w-full')}>
                <PawPrint size={18} aria-hidden /> {t('pet.title')}
              </Link>
            </div>
            <Link to="/cyber" className={buttonClasses('primary', 'lg', 'w-full')}>
              <ShieldCheck size={22} aria-hidden /> {t('cyber.title')}
            </Link>
            {roles.data && roles.data.length > 0 && (
              <Link to="/admin" className={buttonClasses('secondary', 'md', 'w-full')}>
                <ClipboardCheck size={18} aria-hidden /> {t('home.admin')}
              </Link>
            )}
          </Panel>

          <div className="flex flex-col gap-5">
            <Panel title={t('home.progress')}>
              <dl className="grid grid-cols-3 gap-3 text-center">
                <Stat icon={<Star className="fill-gold text-wood-dark" aria-hidden />} label={t('home.level')} value={progression.data?.level} />
                <Stat icon={<Sparkles className="text-water-dark" aria-hidden />} label={t('home.xp')} value={progression.data?.xp} />
                <Stat icon={<Coins className="text-path-dark" aria-hidden />} label={t('home.gold')} value={progression.data?.gold} />
              </dl>
            </Panel>

            <NextQuest />
            {learningProfile}

            {uid && <AdventureSlot uid={uid} />}
            {uid && <ParentCardSlot uid={uid} />}
            {uid && <ClassesSlot uid={uid} />}
            {uid && <MissionsPanel uid={uid} />}

            {isGuest && <GuestUpgrade under13={under13} />}
            <PrivacyLink className="self-center" />
          </div>
        </div>
      </div>

      {signOutModal}
      <AchievementToast />
        <DuelInvites />
    </main>
  )
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: number | undefined }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-2xl border-2 border-wood/30 bg-white/70 p-3">
      {icon}
      <dt className="text-xs font-bold tracking-wide text-wood-dark uppercase">{label}</dt>
      <dd className="font-display text-2xl font-bold">{value ?? '–'}</dd>
    </div>
  )
}
