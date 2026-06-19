import express from 'express';
import { CONFIG } from './config/constants.js';
import predictRoutes from './routes/predictRoutes.js';

const app = express();

app.use(express.json());

// Routes Mount Point
app.use('/api', predictRoutes);

// Catch-All Global Error Handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    error: err.message || 'Fatal Exception inside Real Estate Prediction Pipeline.'
  });
});

app.listen(CONFIG.PORT, () => {
  console.log(`STR Yield Engine actively listening on port ${CONFIG.PORT}`);
});