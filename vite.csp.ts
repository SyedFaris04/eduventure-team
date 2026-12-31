import type { Plugin } from 'vite'

/** The page's rules for what may run or be contacted: a second lock against cross-site scripting if escaping ever fails. */
export function policy(connect: (string | undefined)[]): string {
  const hosts = [...new Set(connect.filter((u) => u).map((u) => new URL(u!).origin))]
  const sockets = hosts.filter((h) => h.startsWith('https:')).map((h) => h.replace('https:', 'wss:'))
  return Object.entries({
    'default-src': "'self'",
    'script-src': "'self'",
    'style-src': "'self' 'unsafe-inline'", // React and Motion set style attributes
    'img-src': "'self' data: blob:",
    'font-src': "'self' data:",
    'media-src': "'self' data: blob:",
    'connect-src': ["'self' data: blob:", ...hosts, ...sockets].join(' '),
    'worker-src': "'self' blob:",
    'object-src': "'none'",
    'base-uri': "'self'",
    'form-action': "'self'",
  })
    .map(([k, v]) => `${k} ${v}`)
    .join('; ')
}

/** Writes the policy into the built page: GitHub Pages can't send it as a header. Not in development, where Vite needs inline scripts. */
export const csp = (keys: string[] = [], hosts: string[] = []): Plugin => {
  let env: Record<string, string> = {}
  return {
    name: 'content-security-policy',
    apply: 'build',
    configResolved: (config) => void (env = config.env),
    transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy([...keys.map((k) => env[k]), ...hosts]) }, injectTo: 'head-prepend' }],
  }
}
