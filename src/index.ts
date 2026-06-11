import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { logger } from './middleware/logger.js';
import { seed } from './lib/seed.js';

import apiRoutes from './routes/apiRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';

const app  = express();
const PORT = process.env['PORT'] ?? 3001;

app.use(cors({ origin: process.env['FRONTEND_URL'] ?? 'http://localhost:5173' }));
app.use(express.json());
app.use(logger);
app.use('/api', apiRoutes);
app.use(errorHandler);

app.listen(PORT, async () => {
  await seed();
  console.log(`Steakz API running on http://localhost:${PORT}`);
});
