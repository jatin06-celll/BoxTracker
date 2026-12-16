import crypto from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;

/**
 * Derives a 32-byte AES-256 key from the configured secret string.
 * @param {string} secret
 */
function deriveKey(secret: string): Buffer {
  if (!secret || secret.length < 32) {
    throw new Error('CREDENTIAL_ENCRYPTION_KEY must be at least 32 characters.');
  }
  return crypto.createHash('sha256').update(secret, 'utf8').digest();
}

/**
 * Encrypts a JSON-serializable credential object using AES-256-GCM.
 * @param {Record<string, unknown>} payload
 * @param {string} secret
 * @returns {{ ciphertext: string, iv: string, authTag: string }}
 */
export function encryptJson(
  payload: Record<string, unknown>,
  secret: string
): { ciphertext: string; iv: string; authTag: string } {
  const key = deriveKey(secret);
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const plaintext = JSON.stringify(payload);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    ciphertext: encrypted.toString('base64'),
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64')
  };
}

/**
 * Decrypts an AES-256-GCM encrypted credential object.
 * @param {{ ciphertext: string, iv: string, authTag: string }} encryptedData
 * @param {string} secret
 * @returns {Record<string, unknown>}
 */
export function decryptJson(
  encryptedData: { ciphertext: string; iv: string; authTag: string },
  secret: string
): Record<string, unknown> {
  if (!encryptedData?.ciphertext || !encryptedData?.iv || !encryptedData?.authTag) {
    throw new Error('Encrypted credential payload is incomplete.');
  }

  const key = deriveKey(secret);
  const iv = Buffer.from(encryptedData.iv, 'base64');
  const authTag = Buffer.from(encryptedData.authTag, 'base64');
  const ciphertext = Buffer.from(encryptedData.ciphertext, 'base64');

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return JSON.parse(decrypted.toString('utf8'));
}
