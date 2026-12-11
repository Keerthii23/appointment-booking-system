import { Router } from 'express';
import { login, register } from '../controllers/authController.js';
import { authRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// Limit credential and account-creation attempts independently of general API traffic.
router.post('/register', authRateLimiter, register);
router.post('/login', authRateLimiter, login);

export default router;
