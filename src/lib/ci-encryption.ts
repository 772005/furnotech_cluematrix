/**
 * CodeIgniter 3 Encryption library — JS reimplementation.
 *
 * The legacy PHP app stored user passwords using CI's `encryption->encrypt(...)`.
 * Format of the stored string:
 *   - First 128 hex chars (= 64 bytes) = SHA-512 HMAC
 *   - Then base64-encoded ciphertext (16-byte IV prefix + AES-256-CBC ciphertext)
 *
 * Cipher key + HMAC key are derived from `encryption_key` in
 * `application/config/config.php` via custom HKDF (sha-512).
 */

import crypto from 'crypto'

const ENCRYPTION_KEY = 'd41d8cd98f00b204e9800998ecf8427e'  // from config.php
const HASH = 'sha512'
const IV_LENGTH = 16          // AES-256-CBC block size
const HMAC_LENGTH = 64        // SHA-512 output size
const CIPHER_KEY_LENGTH = 32  // AES-256

function hkdf(key: Buffer, salt: Buffer, length: number, info: string): Buffer {
  // CI's HKDF: PRK = HMAC(salt, IKM); then expand
  const prk = crypto.createHmac(HASH, salt).update(key).digest()
  let okm = Buffer.alloc(0)
  let prev = Buffer.alloc(0)
  let blockIndex = 1
  while (okm.length < length) {
    prev = crypto
      .createHmac(HASH, prk)
      .update(Buffer.concat([prev, Buffer.from(info, 'utf8'), Buffer.from([blockIndex])]))
      .digest()
    okm = Buffer.concat([okm, prev])
    blockIndex++
  }
  return okm.subarray(0, length)
}

function deriveKeys(encryptionKey: string) {
  const keyBuf = Buffer.from(encryptionKey, 'utf8')
  const emptySalt = Buffer.alloc(crypto.createHash(HASH).digest().length)
  const cipherKey = hkdf(keyBuf, emptySalt, CIPHER_KEY_LENGTH, 'encryption')
  const hmacKey = hkdf(keyBuf, emptySalt, HMAC_LENGTH, 'authentication')
  return { cipherKey, hmacKey }
}

export function decryptCI(stored: string): string | null {
  if (!stored || stored.length < HMAC_LENGTH * 2) return null

  try {
    const { cipherKey, hmacKey } = deriveKeys(ENCRYPTION_KEY)

    // 1. split stored = [HMAC hex (128 chars)] + [base64 payload]
    const hmacHex = stored.substring(0, HMAC_LENGTH * 2)
    const payloadB64 = stored.substring(HMAC_LENGTH * 2)
    const payload = Buffer.from(payloadB64, 'base64')
    if (payload.length <= IV_LENGTH) return null

    // 2. verify HMAC
    const calcHmac = crypto.createHmac(HASH, hmacKey).update(payload).digest('hex')
    if (calcHmac !== hmacHex) return null

    // 3. AES-256-CBC decrypt
    const iv = payload.subarray(0, IV_LENGTH)
    const ciphertext = payload.subarray(IV_LENGTH)
    const decipher = crypto.createDecipheriv('aes-256-cbc', cipherKey, iv)
    const plain = Buffer.concat([decipher.update(ciphertext), decipher.final()])
    return plain.toString('utf8')
  } catch {
    return null
  }
}

/**
 * Verify a candidate password against a stored CI-encrypted password.
 * Returns true if they match.
 */
export function verifyCIPassword(candidate: string, storedEncrypted: string): boolean {
  const decrypted = decryptCI(storedEncrypted)
  if (decrypted === null) return false
  return decrypted === candidate
}
