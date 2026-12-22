import { useEffect, useRef, type ReactNode } from 'react'

/** A file in the website's public folder (the site lives under /eduventure-team/ on GitHub Pages). */
export const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`
export const shot = (name: string) => asset(`shots/${name}.jpg`)
export const brandIcon = (name: string) => asset(`branding/icons/${name}.svg`)
export const mascot = (mood: 'happy' | 'excited' | 'thinking' | 'celebrating' | 'encouraging') => asset(`branding/mascot/mascot-${mood}.svg`)

/** Adds `.in` once the element reaches the screen, so it fades up (CSS keeps it visible when motion is reduced). */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') return void el.classList.add('in')
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        el.classList.add('in')
        io.disconnect()
      },
      { rootMargin: '0px 0px -8% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return ref
}

/** A page section: a small glowing eyebrow, a gold title and a lead line, then the content. */
export function Section({ id, eyebrow, title, lead, children, className = '' }: { id: string; eyebrow?: string; title: string; lead?: string; children: ReactNode; className?: string }) {
  const ref = useReveal<HTMLDivElement>()
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`relative px-4 py-16 sm:py-20 ${className}`}>
      <div ref={ref} className="reveal mx-auto max-w-6xl">
        {eyebrow && <p className="text-center text-sm font-bold tracking-[0.2em] text-glow uppercase glow-text">{eyebrow}</p>}
        <h2 id={`${id}-title`} className="title-gold mx-auto max-w-3xl text-center font-display text-3xl leading-tight font-bold text-balance sm:text-4xl lg:text-5xl">
          {title}
        </h2>
        {lead && <p className="mx-auto mt-4 max-w-2xl text-center text-lg text-mist text-balance">{lead}</p>}
        <div className="mt-10">{children}</div>
      </div>
    </section>
  )
}

/** A lazy screenshot with its size set, so nothing jumps while it loads. */
export function Shot({ name, alt, className = '', eager = false }: { name: string; alt: string; className?: string; eager?: boolean }) {
  return <img src={shot(name)} alt={alt} width={1280} height={720} loading={eager ? 'eager' : 'lazy'} decoding="async" className={className} />
}

/** A brand icon (site/brand/art.ts). Decorative unless given a label. */
export function BrandIcon({ name, size = 48, label, className = '' }: { name: string; size?: number; label?: string; className?: string }) {
  return <img src={brandIcon(name)} alt={label ?? ''} width={size} height={size} loading="lazy" decoding="async" className={`drop-shadow-[0_0_12px_rgb(62_230_255/0.35)] ${className}`} />
}
