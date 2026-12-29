import { CheckCircle2, Download, FileDown, Gamepad2, ShieldQuestion, Smartphone } from 'lucide-react'
import type { SiteCopy } from '../App'
import { APK_URL, PLAY_URL } from '../links'
import { asset, Section, Shot } from '../ui'

const STEPS = [
  { key: 'one', Icon: Download },
  { key: 'two', Icon: FileDown },
  { key: 'three', Icon: ShieldQuestion },
  { key: 'four', Icon: CheckCircle2 },
] as const

/** Both ways to play: the browser (a laptop showing the real game) and Android (a sideways phone, as the app plays). */
export function DownloadSection({ t }: { t: SiteCopy }) {
  const d = t.download
  return (
    <Section id="download" title={d.title} lead={d.lead}>
      <div className="grid gap-6 lg:grid-cols-2">
        <article className="glass flex flex-col gap-5 rounded-3xl p-6">
          {/* A laptop drawn in CSS around a real screenshot. */}
          <div className="mx-auto w-full max-w-md">
            <div className="rounded-t-2xl border-[6px] border-b-0 border-wood-dark bg-wood-dark p-1 shadow-[0_8px_18px_rgb(59_42_30/0.3)]">
              <Shot name="play-explore" alt={d.web.shot} className="aspect-video w-full rounded-lg object-cover" />
            </div>
            <div className="mx-auto h-3 w-[112%] -translate-x-[5.4%] rounded-b-xl bg-gradient-to-b from-wood to-wood-dark" />
          </div>
          <h3 className="font-display text-2xl font-bold text-star">{d.web.title}</h3>
          <p className="text-mist">{d.web.text}</p>
          <a href={PLAY_URL} className="btn btn-gold btn-lg mt-auto">
            <Gamepad2 aria-hidden /> {d.web.button}
          </a>
          <p className="text-sm text-mist">{d.iphone}</p>
        </article>

        <article className="glass flex flex-col gap-5 rounded-3xl p-6">
          {/* A phone held sideways, drawn in CSS, around a real screenshot from a phone. */}
          <div className="mx-auto w-full max-w-md rounded-[1.6rem] border-[7px] border-wood-dark bg-wood-dark shadow-[0_8px_18px_rgb(59_42_30/0.3)]">
            <img src={asset('shots/phone-explore.jpg')} alt={d.android.shot} width={1480} height={720} loading="lazy" decoding="async" className="aspect-[740/360] w-full rounded-[1.1rem] object-cover" />
          </div>
          <h3 className="font-display text-2xl font-bold text-star">{d.android.title}</h3>
          <p className="text-mist">{d.android.text}</p>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <a href={APK_URL} className="btn btn-gem btn-lg flex-1">
              <Smartphone aria-hidden /> {d.android.button}
            </a>
            <img src={asset('apk-qr.svg')} alt={d.qrAlt} width={112} height={112} loading="lazy" className="mx-auto hidden rounded-xl bg-white p-1.5 sm:block" />
          </div>
          <p className="text-sm font-bold text-gem">{d.android.requires}</p>
          <ol className="grid gap-2 sm:grid-cols-2">
            {STEPS.map(({ key, Icon }, i) => (
              <li key={key} className="flex items-start gap-3 rounded-2xl border border-wood/30 bg-white/60 p-3">
                <span className="relative grid size-10 shrink-0 place-items-center rounded-xl bg-gem/15 text-gem">
                  <Icon size={20} aria-hidden />
                  <span className="absolute -top-2 -start-2 grid size-5 place-items-center rounded-full bg-gem text-xs font-bold text-white">{i + 1}</span>
                </span>
                <span className="text-sm font-semibold text-star">{d.steps[key]}</span>
              </li>
            ))}
          </ol>
          <p className="hidden text-sm text-mist sm:block">{d.qr}</p>
          <p className="text-sm text-mist">{d.updates}</p>
        </article>
      </div>
    </Section>
  )
}
