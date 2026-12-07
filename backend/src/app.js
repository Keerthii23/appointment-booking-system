import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import apiRoutes from './routes/index.js';
import { notFoundHandler } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(
  cors({
    origin: env.clientUrl,
  })
);
app.use(express.json());

// API routes
app.use('/api', apiRoutes);

// 404 & global error handlers
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
