import { calculateJwkThumbprint } from 'jose'

// Two RSA-3072 keys, one job each: RSA-PSS signs certificates, RSA-OAEP opens sealed reports. The private halves are
// Worker secrets; the public halves are worked out from them and published at /keys.

const SIGN = { name: 'RSA-PSS', hash: 'SHA-256' } as const
const PSS = { name: 'RSA-PSS', saltLength: 32 } as const
const BOX = { name: 'RSA-OAEP', hash: 'SHA-256' } as const

export const b64u = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
export const unb64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
const utf8 = (s: string) => new TextEncoder().encode(s)

export type PublicKeyInfo = { keyId: string; jwk: JsonWebKey }
const publicHalf = async (privateJwk: string): Promise<PublicKeyInfo> => {
  const { kty, n, e } = JSON.parse(privateJwk) as { kty: string; n: string; e: string }
  return { keyId: await calculateJwkThumbprint({ kty, n, e }), jwk: { kty, n, e, ext: true } }
}

type Keys = { sign: PublicKeyInfo; box: PublicKeyInfo; signKey: CryptoKey; boxKey: CryptoKey }
let cached: { from: string; keys: Promise<Keys> } | undefined

/** Imported once per Worker instance; importing a private key on every request is slow. */
export function loadKeys(env: { RSA_SIGN_PRIVATE_JWK: string; RSA_BOX_PRIVATE_JWK: string }): Promise<Keys> {
  const from = env.RSA_SIGN_PRIVATE_JWK + env.RSA_BOX_PRIVATE_JWK
  if (cached?.from !== from) {
    const load = async (): Promise<Keys> => ({
      sign: await publicHalf(env.RSA_SIGN_PRIVATE_JWK),
      box: await publicHalf(env.RSA_BOX_PRIVATE_JWK),
      signKey: await crypto.subtle.importKey('jwk', JSON.parse(env.RSA_SIGN_PRIVATE_JWK), SIGN, false, ['sign']),
      boxKey: await crypto.subtle.importKey('jwk', JSON.parse(env.RSA_BOX_PRIVATE_JWK), BOX, false, ['unwrapKey']),
    })
    cached = { from, keys: load() }
  }
  return cached.keys
}

export const signText = async (keys: Keys, text: string) => b64u(await crypto.subtle.sign(PSS, keys.signKey, utf8(text)))

export async function verifyText(jwk: JsonWebKey, text: string, signature: string): Promise<boolean> {
  const key = await crypto.subtle.importKey('jwk', jwk, SIGN, false, ['verify'])
  return crypto.subtle.verify(PSS, key, unb64u(signature), utf8(text))
}

export type Sealed = { keyId: string; wrappedKey: string; iv: string; ciphertext: string }

/** Ties a sealed report to its writer: the same ciphertext under another player's name will not open. */
const owner = (playerId: string) => utf8(`report:${playerId}`)

/** Opens a report sealed in the browser. Throws when it was changed, or sealed for another key or player. */
export async function open(keys: Keys, s: Sealed, playerId: string): Promise<unknown> {
  if (s.keyId !== keys.box.keyId) throw new Error('sealed for another key')
  const aes = await crypto.subtle.unwrapKey('raw', unb64u(s.wrappedKey), keys.boxKey, BOX, { name: 'AES-GCM', length: 256 }, false, ['decrypt'])
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64u(s.iv), additionalData: owner(playerId) }, aes, unb64u(s.ciphertext))
  return JSON.parse(new TextDecoder().decode(plain))
}

/** The browser's half: a fresh AES key for every report, wrapped with the server's public RSA key. */
export async function seal(box: PublicKeyInfo, body: unknown, playerId: string): Promise<Sealed> {
  const rsa = await crypto.subtle.importKey('jwk', box.jwk, BOX, false, ['wrapKey'])
  const aes = (await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt'])) as CryptoKey
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: owner(playerId) }, aes, utf8(JSON.stringify(body)))
  return { keyId: box.keyId, wrappedKey: b64u((await crypto.subtle.wrapKey('raw', aes, rsa, BOX)) as ArrayBuffer), iv: b64u(iv), ciphertext: b64u(ciphertext) }
}
