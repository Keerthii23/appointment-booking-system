import { createHmac } from 'node:crypto';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { hashPassword, verifyPassword } from '../utils/password.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s()-]{7,15}$/;

const createToken = (userId) => {
  if (!env.jwtSecret) throw new Error('JWT_SECRET must be configured before authentication can be used.');
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ sub: userId, iat: now, exp: now + 60 * 60 * 24 })).toString('base64url');
  const signature = createHmac('sha256', env.jwtSecret).update(`${header}.${payload}`).digest('base64url');
  return `${header}.${payload}.${signature}`;
};

const publicUser = (user) => ({
  id: user._id,
  fullName: user.fullName,
  email: user.email,
  phone: user.phone,
  role: user.role || 'customer',
});

export const register = async (req, res, next) => {
  if (!env.jwtSecret) return res.status(503).json({ status: 'error', message: 'Authentication is not configured on the server.' });
  try {
    const { fullName, email, phone, password } = req.body;
    if (typeof fullName !== 'string' || !fullName.trim() || fullName.trim().length > 100 ||
        typeof email !== 'string' || !EMAIL_REGEX.test(email.trim()) ||
        typeof phone !== 'string' || !PHONE_REGEX.test(phone.trim()) ||
        typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ status: 'error', message: 'Provide a name, valid email, valid phone number, and password of at least 8 characters.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) return res.status(409).json({ status: 'error', message: 'An account with this email already exists.' });

    const passwordHash = await hashPassword(password);
    const user = await User.create({
      fullName: fullName.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      passwordHash,
    });

    return res.status(201).json({
      status: 'success',
      data: { user: publicUser(user), token: createToken(String(user._id)) },
    });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ status: 'error', message: 'An account with this email already exists.' });
    return next(error);
  }
};

export const login = async (req, res, next) => {
  if (!env.jwtSecret) return res.status(503).json({ status: 'error', message: 'Authentication is not configured on the server.' });
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = req.body.password;
    if (!email || !EMAIL_REGEX.test(email) || typeof password !== 'string' || !password) {
      return res.status(400).json({ status: 'error', message: 'A valid email and password are required.' });
    }

    const user = await User.findOne({ email }).select('+passwordHash');
    // Always perform scrypt, even when the email has no matching account.
    const valid = await verifyPassword(password, user?.passwordHash);
    if (!valid) return res.status(401).json({ status: 'error', message: 'Invalid email or password.' });

    return res.status(200).json({
      status: 'success',
      data: { user: publicUser(user), token: createToken(String(user._id)) },
    });
  } catch (error) {
    return next(error);
  }
};
