// The browser's half of the RSA work, and the pieces both sides share. The Worker's half, with the private keys, is
// ../crypto.ts. Only WebCrypto is used, so nothing here is home-made cryptography.

export const SIGN = { name: 'RSA-PSS', hash: 'SHA-256' } as const
export const PSS = { name: 'RSA-PSS', saltLength: 32 } as const
export const BOX = { name: 'RSA-OAEP', hash: 'SHA-256' } as const

export const b64u = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
export const unb64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
export const utf8 = (s: string) => new TextEncoder().encode(s)

export type PublicKeyInfo = { keyId: string; jwk: JsonWebKey }

/** Does this signature fit this exact text? One changed letter and the answer is no. */
export async function verifyText(jwk: JsonWebKey, text: string, signature: string): Promise<boolean> {
  const key = await crypto.subtle.importKey('jwk', jwk, SIGN, false, ['verify'])
  return crypto.subtle.verify(PSS, key, unb64u(signature), utf8(text))
}

export type Sealed = { keyId: string; wrappedKey: string; iv: string; ciphertext: string }

/** Ties a sealed report to its writer: the same ciphertext under another player's name will not open. */
export const owner = (playerId: string) => utf8(`report:${playerId}`)

/** The browser's half: a fresh AES key for every report, wrapped with the server's public RSA key. */
export async function seal(box: PublicKeyInfo, body: unknown, playerId: string): Promise<Sealed> {
  const rsa = await crypto.subtle.importKey('jwk', box.jwk, BOX, false, ['wrapKey'])
  const aes = (await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt'])) as CryptoKey
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: owner(playerId) }, aes, utf8(JSON.stringify(body)))
  return { keyId: box.keyId, wrappedKey: b64u((await crypto.subtle.wrapKey('raw', aes, rsa, BOX)) as ArrayBuffer), iv: b64u(iv), ciphertext: b64u(ciphertext) }
}
