import express from 'express';
import { connectDB } from './config.js';
import userRoutes from './routes/userRoutes.js';
import appRoutes from './routes/appRoutes.js';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
dotenv.config();

const app = express();
await connectDB();
const PORT = process.env.PORT || 3000;

// MIDDLEWARES permite al servidor entender y traducir los archivos json y los datos de un formulario.
app.use(express.json());
app.use(express.urlencoded({ extended: true}))

// En la demo web solo se autoriza el origen configurado.
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',').map(origin => origin.trim()).filter(Boolean);
app.use(cors({
    origin: process.env.NODE_ENV === 'production' ? allowedOrigins : true
}));

// Render comprueba que el servidor y la conexión a MongoDB estén disponibles.
app.get('/health', (req, res) => {
    const ready = mongoose.connection.readyState === 1;
    res.status(ready ? 200 : 503).json({ status: ready ? 'ok' : 'unavailable' });
});

// Limite global de escrituras para la demostración pública (por instancia).
// No sustituye autenticación ni autorización.
let windowStart = Date.now();
let writes = 0;
if (process.env.DEMO_MODE === 'true') {
    app.use('/api', (req, res, next) => {
        const now = Date.now();
        if (now - windowStart >= 60_000) {
            windowStart = now;
            writes = 0;
        }
        if (writes >= 60) {
            res.set('Retry-After', String(Math.ceil((60_000 - (now - windowStart)) / 1000)));
            return res.status(429).json({ message: 'Limite de la demo alcanzado. Intenta nuevamente en un minuto.' });
        }
        writes++;
        next();
    });
}

app.use('/api', userRoutes);
app.use('/app', appRoutes);

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server run on http://localhost:${PORT}`)
})