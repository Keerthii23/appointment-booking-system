import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);
const SALT_HEX_LENGTH = 32;
const HASH_HEX_LENGTH = 128;

export const hashPassword = async (password, salt = randomBytes(16).toString('hex')) => {
  const derived = await scrypt(password, salt, 64);
  return `${salt}:${derived.toString('hex')}`;
};

export const verifyPassword = async (password, stored) => {
  if (typeof password !== 'string' || typeof stored !== 'string') return false;

  const parts = stored.split(':');
  if (parts.length !== 2) return false;

  const [salt, hash] = parts;
  if (!new RegExp(`^[a-f0-9]{${SALT_HEX_LENGTH}}$`, 'i').test(salt) ||
      !new RegExp(`^[a-f0-9]{${HASH_HEX_LENGTH}}$`, 'i').test(hash)) {
    return false;
  }

  const expected = Buffer.from(hash, 'hex');
  const derived = await scrypt(password, salt, expected.length);
  return timingSafeEqual(expected, derived);
};
