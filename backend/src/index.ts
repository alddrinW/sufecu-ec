import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';

import { PrismaClient } from '@prisma/client';
import adminRoutes from './routes/adminRoutes';
import publicRoutes from './routes/publicRoutes';
import electionRoutes from './routes/electionRoutes';

dotenv.config();

const app = express();
export const prisma = new PrismaClient();

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '../../uploads')));

// Routes
app.use('/api/admin', adminRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/election', electionRoutes);

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`Backend is running on port ${PORT}`);
});
