import { startMusicDirector } from '../audio/director'
import { Capacitor } from '@capacitor/core'
import { useSyncExternalStore, type ComponentType } from 'react'
import { createBrowserRouter, Link, Navigate, RouterProvider, useNavigate, type RouteObject } from 'react-router'
import { useTranslation } from 'react-i18next'
import { LoadingScreen } from '../features/loading/LoadingScreen'
import { IdleGuard } from '../features/authentication/IdleGuard'
import { useSessionStore } from '../features/authentication/useSession'
import { academicQuery } from '../features/onboarding/useReferenceData'
import { characterQuery } from '../features/character/useCharacter'
import { supabase } from '../services/supabase'
import { BOOT_TASKS } from './bootTasks'
import { RequireProgress } from './guards'
import { nextRequiredRoute } from './progress'
import { queryClient } from './providers'
import { pagePath, routerBasename } from './base'
import { Crash } from './Crash'
import { RotatePrompt } from './RotatePrompt'

function NotFound() {
  const { t } = useTranslation()
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <h1 className="text-3xl font-semibold">{t('common.notFound')}</h1>
        <Link to="/" className="mt-4 inline-block underline">
          {t('common.backToStart')}
        </Link>
      </div>
    </main>
  )
}

function BootRoute() {
  const navigate = useNavigate()
  return (
    <LoadingScreen
      tasks={BOOT_TASKS}
      onDone={async ({ failed }) => {
        const offline = failed.includes('session')
        useSessionStore.setState({ offline })
        const session = offline || !supabase ? null : (await supabase.auth.getSession()).data.session
        const uid = session?.user.id
        // Progress was prefetched during loading, so returning players skip straight to where they left off.
        const target = nextRequiredRoute({
          session: Boolean(session),
          hasAcademicProfile: Boolean(queryClient.getQueryData(academicQuery(uid).queryKey)),
          hasCharacter: Boolean(queryClient.getQueryData(characterQuery(uid).queryKey)),
        })
        navigate(target ?? '/home', { replace: true })
      }}
    />
  )
}

// Shown for the instant a page chunk is downloading on a direct visit.
const hydrateFallbackElement = <div className="min-h-dvh bg-cream" />

/** Lazy page; `guarded` pages sit behind the setup-progress guard. */
function page(load: () => Promise<ComponentType>, guarded = false) {
  return {
    hydrateFallbackElement,
    lazy: async () => {
      const Page = await load()
      return {
        Component: guarded
          ? () => (
              <RequireProgress>
                <Page />
              </RequireProgress>
            )
          : Page,
      }
    },
  }
}

// Every page except the loading screen is its own chunk, so the first download stays small.
const pages: RouteObject[] = [
  { path: '/', element: <BootRoute /> },
  { path: '/welcome', ...page(async () => (await import('../features/landing/WelcomePage')).WelcomePage) },
  { path: '/explore', ...page(async () => (await import('../features/landing/ExplorePage')).ExplorePage) },
  { path: '/login', ...page(async () => (await import('../features/authentication/LoginPage')).LoginPage) },
  { path: '/signup', ...page(async () => (await import('../features/authentication/SignupPage')).SignupPage) },
  { path: '/reset-password', ...page(async () => (await import('../features/authentication/ResetPasswordPage')).ResetPasswordPage) },
  { path: '/update-password', ...page(async () => (await import('../features/authentication/UpdatePasswordPage')).UpdatePasswordPage) },
  { path: '/onboarding', ...page(async () => (await import('../features/onboarding/OnboardingPage')).OnboardingPage, true) },
  {
    path: '/settings/academic',
    ...page(async () => {
      const { OnboardingPage } = await import('../features/onboarding/OnboardingPage')
      return () => <OnboardingPage mode="edit" />
    }, true),
  },
  { path: '/character', ...page(async () => (await import('../features/character/CharacterCreatorPage')).CharacterCreatorPage, true) },
  { path: '/home', ...page(async () => (await import('../features/home/HomePage')).HomePage, true) },
  { path: '/world', ...page(async () => (await import('../features/world/WorldPage')).WorldPage, true) },
  { path: '/library', ...page(async () => (await import('../features/library/LibraryPage')).LibraryPage, true) },
  { path: '/journal', ...page(async () => (await import('../features/journal/JournalPage')).JournalPage, true) },
  { path: '/friends', ...page(async () => (await import('../features/friends/FriendsPage')).FriendsPage, true) },
  { path: '/arena', ...page(async () => (await import('../features/duels/ArenaPage')).ArenaPage, true) },
  { path: '/duel/:id', ...page(async () => (await import('../features/duels/DuelPage')).DuelPage, true) },
  { path: '/learning', ...page(async () => (await import('../features/learning/LearningPage')).LearningPage, true) },
  { path: '/shop', ...page(async () => (await import('../features/shop/ShopPage')).ShopPage, true) },
  // Parents approve here without making a game character, so it is not behind the onboarding guard.
  { path: '/parent', ...page(async () => (await import('../features/parents/ParentPage')).ParentPage) },
  { path: '/teacher', ...page(async () => (await import('../features/teacher/TeacherPage')).TeacherPage) },
  { path: '/pet/skins', ...page(async () => (await import('../features/pet/PetSkinsPage')).PetSkinsPage, true) },
  { path: '/pet', ...page(async () => (await import('../features/pet/PetPage')).PetPage, true) },
  // This game teaches cybersecurity only (decision #84). The Code Academy and Language Hall pages are kept in
  // src/features/academy but have no route; old links to them arrive at Cyber HQ.
  ...['/academy/*', '/hall/*'].map((path) => ({ path, element: <Navigate to="/cyber" replace /> })),
  { path: '/cyber', ...page(async () => (await import('../features/cyber/CyberPage')).CyberPage, true) },
  { path: '/cyber/control', ...page(async () => (await import('../features/cyber/ControlRoomPage')).ControlRoomPage) },
  { path: '/cyber/:mission', ...page(async () => (await import('../features/cyber/MissionPage')).MissionPage, true) },
  { path: '/verify/:code?', ...page(async () => (await import('../features/cyber/VerifyPage')).VerifyPage) },
  { path: '/admin', ...page(async () => (await import('../features/admin/AdminPage')).AdminPage) },
  { path: '/privacy', ...page(async () => (await import('../features/privacy/PrivacyPage')).PrivacyPage) },
  { path: '/styleguide', ...page(async () => (await import('../features/styleguide/StyleguidePage')).StyleguidePage) },
  ...(import.meta.env.DEV
    ? [
        { path: '/dev/hero', ...page(async () => (await import('../world3d/hero/HeroLab')).default) },
        { path: '/dev/world', ...page(async () => (await import('../world3d/WorldLab')).default) },
        { path: '/dev/arena', ...page(async () => (await import('../world3d/arena/ArenaLab')).default) },
        { path: '/dev/board', ...page(async () => (await import('../features/board/BoardLab')).default) },
      ]
    : []),
  { path: '*', element: <NotFound /> },
]
const router = createBrowserRouter([{ errorElement: <Crash />, children: pages }], { basename: routerBasename() })

// Calm music follows the page and the island; it starts on the first tap.
startMusicDirector(router)

// Inside the Android app: the back button, status bar and splash screen.
if (Capacitor.isNativePlatform()) void import('./native').then((m) => m.startNative(router))

const currentPath = () => pagePath(router.state.location.pathname)

export function App() {
  const path = useSyncExternalStore(router.subscribe, currentPath)
  return (
    <>
      <RouterProvider router={router} />
      <IdleGuard />
      {/* The Android app is locked to landscape; browsers on phones are asked to turn sideways. */}
      {!Capacitor.isNativePlatform() && <RotatePrompt path={path} />}
    </>
  )
}
