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

/** Opens a report sealed in the browser. Throws when it was changed, or sealed for another key or player. */
export async function open(keys: Keys, s: Sealed, playerId: string): Promise<unknown> {
  if (s.keyId !== keys.box.keyId) throw new Error('sealed for another key')
  const aes = await crypto.subtle.unwrapKey('raw', unb64u(s.wrappedKey), keys.boxKey, BOX, { name: 'AES-GCM', length: 256 }, false, ['decrypt'])
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64u(s.iv), additionalData: owner(playerId) }, aes, unb64u(s.ciphertext))
  return JSON.parse(new TextDecoder().decode(plain))
}
