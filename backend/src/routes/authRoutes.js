import { Router } from 'express';
import { login, register } from '../controllers/authController.js';
import { loginRateLimiter, registrationRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// Limit credential and account-creation attempts independently of general API traffic.
router.post('/register', registrationRateLimiter, register);
router.post('/login', loginRateLimiter, login);

export default router;
