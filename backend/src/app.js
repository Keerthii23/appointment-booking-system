import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import apiRoutes from './routes/index.js';
import { notFoundHandler } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import { securityHeaders } from './middleware/securityHeaders.js';

const app = express();

app.use(securityHeaders);

app.use(
  cors({
    origin: env.clientUrl,
  })
);
// Keep untrusted JSON payloads bounded to reduce memory-exhaustion risk.
app.use(express.json({ limit: '32kb' }));

// API routes
app.use('/api', apiRoutes);

// 404 & global error handlers
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
