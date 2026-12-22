import { useAudioSettings } from '../../audio/settings'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Move, RotateCcw, RotateCw, Settings, Undo2, X } from 'lucide-react'
import { FeedbackButton } from '../feedback/FeedbackButton'
import { Button, FitToScreen } from '../../components/ui'
import { useCamera } from '../../world3d/cameraStore'
import { PRESETS, type PresetId } from '../../world3d/projection'
import { useQuality } from '../../world3d/qualityStore'
import type { QualityChoice } from '../../world3d/quality'
import { VisibilitySetting } from '../multiplayer/VisibilitySetting'
import { touchScreen, useMoveMode, type MoveMode } from './moveMode'
import { STICK, TURN, useControls } from './controls'
import { useGame } from '../../game/store'

const PRESET_IDS = Object.keys(PRESETS) as PresetId[]
const QUALITIES: QualityChoice[] = ['auto', 'high', 'normal', 'low']
const compact = 'short:min-h-8 short:px-2.5 short:text-xs'
const MOVES: [MoveMode, string][] = [['stick', 'settings.moveStick'], ['tap', 'settings.moveTap']]

function Slider({ label, value, min, max, step = 1, unit = '', onChange }: { label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (v: number) => void }) {
  return (
    <label className="flex flex-col gap-1 text-sm font-semibold short:gap-0 short:text-xs">
      <span className="flex justify-between">
        {label} <span className="text-wood-dark/70">{Math.round(value)}{unit}</span>
      </span>
      <input type="range" aria-label={label} min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="accent-grass-dark" />
    </label>
  )
}

/** World settings: graphics quality and the player's camera (saved on this device). */
export function WorldSettings({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation()
  const cam = useCamera()
  const quality = useQuality()
  const sound = useAudioSettings()
  const move = useMoveMode()
  const controls = useControls()
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onClose])
  const active = PRESET_IDS.find((id) => PRESETS[id].tilt === cam.tilt && PRESETS[id].distance === cam.distance)

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 grid place-items-center overflow-y-auto bg-ink/45 p-3 short:p-1">
      <section role="dialog" aria-modal="true" aria-label={t('settings.title')} className="relative flex w-full max-w-md flex-col gap-4 rounded-3xl border-4 border-wood bg-cream p-4 shadow-[0_0_0_3px_var(--color-wood-dark),0_16px_40px_rgb(0_0_0/0.4)] short:grid short:h-full short:max-w-4xl short:grid-cols-2 short:grid-rows-[auto_minmax(0,1fr)] short:gap-x-5 short:gap-y-2 short:overflow-hidden short:p-3">
        <button type="button" onClick={onClose} aria-label={t('common.close')} className="absolute end-3 top-3 rounded-lg p-1 hover:bg-wood/10">
          <X aria-hidden />
        </button>
        <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-wood-dark short:col-span-2 short:text-xl">
          <Settings aria-hidden /> {t('settings.title')}
        </h2>

        {/* Sideways phones: each column shrinks to fit rather than scrolling, so no button ends up cut off. */}
        <FitToScreen>
        <div className="flex flex-col gap-2 short:gap-1">
          <p className="font-display font-semibold">{t('settings.camera')}</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 short:gap-1">
            {PRESET_IDS.map((id) => (
              <Button key={id} variant={active === id ? 'primary' : 'secondary'} aria-pressed={active === id} onClick={() => cam.preset(id)} className="short:min-h-8 short:px-1 short:text-xs short:whitespace-nowrap">
                {t(`settings.preset.${id}`)}
              </Button>
            ))}
          </div>
          <Slider label={t('settings.tilt')} value={cam.tilt} min={25} max={70} onChange={(tilt) => cam.set({ tilt })} />
          <Slider label={t('settings.zoom')} value={cam.distance} min={9} max={32} step={0.5} onChange={(distance) => cam.set({ distance })} />
          <Slider label={t('settings.fov')} value={cam.fov} min={25} max={50} onChange={(fov) => cam.set({ fov })} />
          <Slider label={t('settings.rotation')} value={cam.yaw} min={0} max={359} onChange={(yaw) => cam.set({ yaw })} />
          <Slider label={t('settings.turnSpeed')} unit="%" value={controls.turn * 100} min={TURN[0] * 100} max={TURN[1] * 100} step={10} onChange={(v) => controls.save({ turn: v / 100 })} />
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" onClick={() => cam.rotate(-45)} aria-label={t('settings.turnLeft')} className="short:min-h-8 short:px-2.5">
              <RotateCcw size={16} aria-hidden />
            </Button>
            <Button variant="secondary" onClick={() => cam.rotate(45)} aria-label={t('settings.turnRight')} className="short:min-h-8 short:px-2.5">
              <RotateCw size={16} aria-hidden />
            </Button>
            <Button variant="secondary" onClick={cam.reset} aria-label={t('settings.reset')} className="ms-auto short:min-h-8 short:px-2.5 short:text-xs">
              <Undo2 size={16} aria-hidden /> {t('settings.resetShort')}
            </Button>
          </div>
          <p className="text-xs text-wood-dark/80 short:hidden">{t('settings.hint')}</p>
        </div>
        </FitToScreen>

        {/* Sideways phones: sound, graphics and visibility share the right-hand column. */}
        <FitToScreen>
        <div className="flex flex-col gap-4 short:gap-1.5">
        <div className="flex flex-col gap-2 short:gap-1">
          <p className="flex items-center justify-between font-display font-semibold">
            {t('settings.sound')}
            <Button variant={sound.muted ? 'secondary' : 'primary'} aria-pressed={!sound.muted} onClick={() => sound.set({ muted: !sound.muted })} className={compact}>
              {sound.muted ? t('settings.soundOff') : t('settings.soundOn')}
            </Button>
          </p>
          <div className="flex flex-col gap-2 short:grid short:grid-cols-2 short:gap-3">
          <Slider label={t('settings.music')} value={Math.round(sound.music * 100)} min={0} max={100} onChange={(v) => sound.set({ music: v / 100 })} />
          <Slider label={t('settings.effects')} value={Math.round(sound.effects * 100)} min={0} max={100} onChange={(v) => sound.set({ effects: v / 100 })} />
          </div>
        </div>

        {/* Touch screens walk one way at a time; with a mouse, clicking and the keys both work. */}
        {touchScreen() && (
          <div className="flex flex-col gap-2 short:gap-1">
            <div className="flex flex-col gap-2 short:flex-row short:items-center short:justify-between">
            <p className="font-display font-semibold">{t('settings.moving')}</p>
            <div className="flex gap-2">
              {MOVES.map(([m, label]) => (
                <Button key={m} variant={move.mode === m ? 'primary' : 'secondary'} aria-pressed={move.mode === m} onClick={() => move.set(m)} className={compact}>
                  {t(label)}
                </Button>
              ))}
            </div>
            </div>
            {move.mode === 'stick' && (
              <Slider label={t('settings.stickSensitivity')} unit="%" value={controls.stick * 100} min={STICK[0] * 100} max={STICK[1] * 100} step={5} onChange={(v) => controls.save({ stick: v / 100 })} />
            )}
          </div>
        )}

        <div className="flex flex-col gap-2 short:gap-1">
          <p className="font-display font-semibold">{t('settings.graphics')}</p>
          <div className="flex gap-2">
            {QUALITIES.map((q) => (
              <Button key={q} variant={quality.choice === q ? 'primary' : 'secondary'} aria-pressed={quality.choice === q} onClick={() => quality.setChoice(q)} className={compact}>
                {t(`world.qualityLevel.${q}`)}
              </Button>
            ))}
          </div>
        </div>
        {import.meta.env.VITE_ROOMS_URL && <VisibilitySetting />}
        <div className="flex flex-wrap gap-2">
          {/* Moving and resizing the on-screen buttons (decision #79): Settings closes so the whole screen shows. */}
          <Button variant="secondary" onClick={() => useGame.setState({ settings: false, customising: true })} className={compact}>
            <Move size={16} aria-hidden /> {t('settings.customise')}
          </Button>
          <FeedbackButton className={compact} />
        </div>
        </div>
        </FitToScreen>
      </section>
    </div>
  )
}
