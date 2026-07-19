require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { connectDB, disconnectDB } = require('./config/db');

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 3000;

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));

const allowedOrigins = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  process.env.FRONTEND_URL // ej: https://chile-life.vercel.app
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    callback(new Error('No permitido por CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

const generalLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 500,
  message: { error: 'Demasiadas peticiones. Intenta de nuevo en un momento.' },
  standardHeaders: true,
  legacyHeaders: false
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  message: { error: 'Demasiados intentos de autenticación. Espera 15 minutos.' },
  standardHeaders: true,
  legacyHeaders: false
});

const compraLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  message: { error: 'Demasiadas compras. Espera un momento.' },
  standardHeaders: true,
  legacyHeaders: false
});

app.use(generalLimiter);
app.use(express.json({ limit: '10kb' }));

app.use((req, res, next) => {
  if (req.body) {
    const sanitize = (obj) => {
      for (let key in obj) {
        if (key.startsWith('$') || key.startsWith('_')) {
          delete obj[key];
        } else if (typeof obj[key] === 'object' && obj[key] !== null) {
          sanitize(obj[key]);
        }
      }
    };
    sanitize(req.body);
  }
  next();
});

app.use('/api/auth', authLimiter, require('./routes/auth'));
app.use('/api/roblox', require('./routes/roblox'));
app.use('/api/denuncias', require('./routes/denuncias'));
app.use('/api/funcionarios', require('./routes/funcionarios'));
app.use('/api/investigaciones', require('./routes/investigaciones'));
app.use('/api/personas-buscadas', require('./routes/personasBuscadas'));
app.use('/api/incautaciones', require('./routes/incautaciones'));
app.use('/api/multas', require('./routes/multas'));
app.use('/api/vehiculos', require('./routes/vehiculos'));
app.use('/api/bienes', require('./routes/bienes'));
app.use('/api/antecedentes', require('./routes/antecedentes'));
app.use('/api/sumarios', require('./routes/sumarios'));
app.use('/api/blackmarket', require('./routes/blackMarket'));
app.use('/api/tienda', compraLimiter, require('./routes/tienda'));
app.use('/api/concesionario', compraLimiter, require('./routes/concesionario'));
app.use('/api/snsm', require('./routes/snsm'));
app.use('/api/propiedades', require('./routes/propiedades'));
app.use('/api/empresas', require('./routes/empresas'));
app.use('/api/staff', require('./routes/staff'));
app.use('/api/od', compraLimiter, require('./routes/od'));

app.disable('x-powered-by');

app.get('/', (req, res) => {
  res.json({ status: 'ok', service: 'Chile Metropolitano API' });
});

app.use((err, req, res, next) => {
  console.error('[Error]', err.message);
  res.status(500).json({ error: 'Error interno del servidor' });
});

async function start() {
  await connectDB();
  const server = app.listen(PORT, () => {
    console.log(`[Server] Chile Metropolitano corriendo en http://localhost:${PORT}`);
    console.log(`[Server] API base: http://localhost:${PORT}/api`);
    console.log(`[Server] Seguridad: Helmet + RateLimit + CORS activados`);
  });

  process.on('SIGINT', async () => {
    server.close();
    await disconnectDB();
    process.exit(0);
  });
}

start();