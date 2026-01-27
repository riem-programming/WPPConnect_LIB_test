/**
 * WPPConnect WhatsApp API - Producción básica
 * Ubuntu 24.04 | Express + WPPConnect
 */

require('dotenv').config();

const express = require('express');
const rateLimit = require('express-rate-limit');
const wppconnect = require('@wppconnect-team/wppconnect');

const app = express();

/* =========================
   Configuración básica
========================= */

app.use(express.json({ limit: '1mb' }));

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.API_KEY;

/* =========================
   Estado global controlado
========================= */

let client = null;
let isReady = false;

let dailyCounter = {
  date: new Date().toISOString().slice(0, 10),
  count: 0
};

/* =========================
   Utilidades
========================= */

function resetIfNewDay() {
  const today = new Date().toISOString().slice(0, 10);
  if (dailyCounter.date !== today) {
    dailyCounter.date = today;
    dailyCounter.count = 0;
  }
}

/* =========================
   Seguridad
========================= */

// API KEY solo para endpoints sensibles
function apiKeyMiddleware(req, res, next) {
  const key = req.headers['x-api-key'];
  if (key !== API_KEY) {
    return res.status(401).json({
      ok: false,
      error: 'No autorizado'
    });
  }
  next();
}

// Rate limit SOLO para /send
const sendLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minuto
  max: 10, // 10 requests por minuto
  standardHeaders: true,
  legacyHeaders: false
});

/* =========================
   Inicializar WhatsApp
========================= */

wppconnect.create({
  session: 'cat-reminder',
  headless: true,
  autoClose: false
})
.then((c) => {
  client = c;
  isReady = true;
  console.log('✅ WhatsApp conectado y listo');
})
.catch((err) => {
  console.error('❌ Error iniciando WPPConnect', err);
});

/* =========================
   Rutas
========================= */

// Health check (SIN API KEY)
app.get('/health', (req, res) => {
  res.json({
    ok: true,
    whatsappReady: isReady,
    date: dailyCounter.date
  });
});

// Estadísticas del día (PROTEGIDO)
app.get('/stats', apiKeyMiddleware, (req, res) => {
  resetIfNewDay();

  res.json({
    date: dailyCounter.date,
    sentToday: dailyCounter.count
  });
});

// Enviar mensaje (PROTEGIDO + RATE LIMIT)
app.post(
  '/send',
  apiKeyMiddleware,
  sendLimiter,
  async (req, res) => {
    resetIfNewDay();

    if (!isReady || !client) {
      return res.status(503).json({
        ok: false,
        error: 'WhatsApp no está listo'
      });
    }

    const { phone, message } = req.body;

    if (!phone || !message) {
      return res.status(400).json({
        ok: false,
        error: 'phone y message son obligatorios'
      });
    }

    try {
      await client.sendText(`${phone}@c.us`, message);
      dailyCounter.count++;

      res.json({
        ok: true,
        sentToday: dailyCounter.count
      });

    } catch (err) {
      console.error(err);
      res.status(500).json({
        ok: false,
        error: 'Error enviando mensaje'
      });
    }
  }
);

/* =========================
   Arranque servidor
========================= */

app.listen(PORT, () => {
  console.log(`🚀 WPPConnect API corriendo en puerto ${PORT}`);
});
