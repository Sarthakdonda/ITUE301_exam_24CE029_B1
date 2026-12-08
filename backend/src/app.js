import express from 'express';
import cors from 'cors';
import requestLogger from './middleware/requestLogger.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.js';
import hubRoutes from './routes/hubs.js';
import parcelRoutes from './routes/parcels.js';

const app = express();
app.use(requestLogger);
app.use(cors({ origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/hubs', hubRoutes);
app.use('/api/parcels', parcelRoutes);
app.use(notFound);
app.use(errorHandler);
export default app;
