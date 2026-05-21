import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

import calendarRoutes from './routes/calendarRoutes.js';

const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(cors());
app.use(express.json());

/* API ROUTES FIRST */
app.use('/api/calendar', calendarRoutes);

/* TEST ROUTE */
app.get('/api/test', (req, res) => {
  res.json({
    success: true,
    message: 'API Working'
  });
});

/* STATIC FILES LAST */
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'InternHub Backend Running'
  });
});

const PORT = 5000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});