import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);
const SALT_HEX_LENGTH = 32;
const HASH_HEX_LENGTH = 128;
const SALT_PATTERN = /^[a-f0-9]{32}$/i;
const HASH_PATTERN = /^[a-f0-9]{128}$/i;
// A valid-shaped dummy hash keeps unknown-account and malformed-hash logins
// on the same expensive scrypt path as an ordinary password verification.
const DUMMY_SALT = '0'.repeat(SALT_HEX_LENGTH);
const DUMMY_HASH = '0'.repeat(HASH_HEX_LENGTH);

export const hashPassword = async (password, salt = randomBytes(16).toString('hex')) => {
  const derived = await scrypt(password, salt, 64);
  return `${salt}:${derived.toString('hex')}`;
};

export const verifyPassword = async (password, stored) => {
  if (typeof password !== 'string') return false;

  const parts = typeof stored === 'string' ? stored.split(':') : [];
  const [candidateSalt, candidateHash] = parts;
  const hasValidStoredHash = parts.length === 2 &&
    SALT_PATTERN.test(candidateSalt) &&
    HASH_PATTERN.test(candidateHash);

  const salt = hasValidStoredHash ? candidateSalt : DUMMY_SALT;
  const expected = Buffer.from(hasValidStoredHash ? candidateHash : DUMMY_HASH, 'hex');
  const derived = await scrypt(password, salt, expected.length);
  const matches = timingSafeEqual(expected, derived);

  return hasValidStoredHash && matches;
};
