// Makes the two RSA-3072 private keys. They go into .dev.vars (git-ignored) for local work; for the real server run
// this once with --print and paste each value into `npx wrangler secret put`. New keys make old certificates and
// sealed reports unreadable, so an existing .dev.vars is never overwritten.
import { existsSync, writeFileSync } from 'node:fs'
import { webcrypto } from 'node:crypto'

const make = async (name, use) => {
  const { privateKey } = await webcrypto.subtle.generateKey({ name, modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, use)
  const { key_ops, ext, alg, ...jwk } = await webcrypto.subtle.exportKey('jwk', privateKey)
  return JSON.stringify(jwk)
}
const sign = await make('RSA-PSS', ['sign', 'verify'])
const box = await make('RSA-OAEP', ['wrapKey', 'unwrapKey'])

if (process.argv.includes('--print')) {
  console.log(`RSA_SIGN_PRIVATE_JWK:\n${sign}\n\nRSA_BOX_PRIVATE_JWK:\n${box}`)
} else if (existsSync('.dev.vars')) {
  console.error('.dev.vars already exists; delete it yourself if you really want new keys.')
  process.exit(1)
} else {
  writeFileSync('.dev.vars', `# Local secrets. Never commit.\nSUPABASE_PUBLISHABLE_KEY=\nRSA_SIGN_PRIVATE_JWK='${sign}'\nRSA_BOX_PRIVATE_JWK='${box}'\n`)
  console.log('.dev.vars written. Paste your Supabase publishable key into it.')
}
