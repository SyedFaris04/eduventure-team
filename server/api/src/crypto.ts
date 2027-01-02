import { calculateJwkThumbprint } from 'jose'
import { b64u, BOX, owner, PSS, SIGN, unb64u, utf8, type PublicKeyInfo, type Sealed } from './game/sealing'

// Two RSA-3072 keys, one job each: RSA-PSS signs certificates, RSA-OAEP opens sealed reports. The private halves are
// Worker secrets; the public halves are worked out from them and published at /keys.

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

/** Opens an AES-256 key that was locked with the public RSA key. */
export const unwrap = (keys: Keys, wrappedKey: string, use: ('encrypt' | 'decrypt')[] = ['decrypt']) =>
  crypto.subtle.unwrapKey('raw', unb64u(wrappedKey), keys.boxKey, BOX, { name: 'AES-GCM', length: 256 }, false, use)

/** Opens a report sealed in the browser. Throws when it was changed, or sealed for another key or player. */
export async function open(keys: Keys, s: Sealed, playerId: string): Promise<unknown> {
  if (s.keyId !== keys.box.keyId) throw new Error('sealed for another key')
  const aes = await unwrap(keys, s.wrappedKey)
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64u(s.iv), additionalData: owner(playerId) }, aes, unb64u(s.ciphertext))
  return JSON.parse(new TextDecoder().decode(plain))
}

/** A new AES-256 key for one chat, already locked: one slow RSA step opens a whole chat, not one for every message. */
export async function newChatKey(keys: Keys): Promise<string> {
  const rsa = await crypto.subtle.importKey('jwk', keys.box.jwk, BOX, false, ['encrypt'])
  return b64u(await crypto.subtle.encrypt(BOX, rsa, crypto.getRandomValues(new Uint8Array(32))))
}

/** Ties a message to its chat and its sender: moved anywhere else, it does not open. */
const line = (iv: Uint8Array<ArrayBuffer>, m: { chatId: number; senderId: string }) => ({ name: 'AES-GCM', iv, additionalData: utf8(`chat:${m.chatId}:${m.senderId}`) })

export async function sealLine(aes: CryptoKey, m: { chatId: number; senderId: string }, text: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  return `${b64u(iv)}.${b64u(await crypto.subtle.encrypt(line(iv, m), aes, utf8(text)))}`
}

/** The words, or null for a phrase and for anything that was changed or moved. */
export async function openLine(aes: CryptoKey, m: { chatId: number; senderId: string; sealed: string | null }): Promise<string | null> {
  if (!m.sealed) return null
  const [iv, words] = m.sealed.split('.').map(unb64u)
  return crypto.subtle.decrypt(line(iv, m), aes, words).then((b) => new TextDecoder().decode(b), () => null)
}
