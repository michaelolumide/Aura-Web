require('dotenv').config();

const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');

const { apiLimiter } = require('./middleware/rateLimiter');
const { sanitizeBody } = require('./middleware/sanitize');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const apiRoutes = require('./routes');

['JWT_SECRET'].forEach((key) => {
  if (!process.env[key]) {
    console.error(`\n❌ Missing required environment variable: ${key}`);
    console.error('   Copy .env.example to .env and fill in your own values.\n');
    process.exit(1);
  }
});

const app = express();
const PORT = process.env.PORT || 3000;
const isProd = process.env.NODE_ENV === 'production';

app.set('trust proxy', 1);

/* ---------------------------------------------------------------------------
   Security & core middleware
--------------------------------------------------------------------------- */
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        // The site's interactivity (cart, wishlist, filters, countdown,
        // mobile menu) is built with one inline <script> block and
        // onclick="" attributes throughout the markup, so both need to
        // be allowed here.
        scriptSrc: ["'self'", "'unsafe-inline'"],
        scriptSrcAttr: ["'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        // Product photography is currently hotlinked from Unsplash — see
        // README for why, and for recommendations to self-host real photos.
        imgSrc: ["'self'", 'data:', 'blob:', 'https://images.unsplash.com'],
        connectSrc: ["'self'"],
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);

app.use(compression());
app.use(morgan(isProd ? 'combined' : 'dev'));

const allowedOrigins = (process.env.CORS_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(cookieParser());
app.use(sanitizeBody);
app.use('/api', apiLimiter);

/* ---------------------------------------------------------------------------
   Static assets
--------------------------------------------------------------------------- */
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), { maxAge: '7d' }));
app.use('/admin', express.static(path.join(__dirname, 'admin')));
app.use(express.static(path.join(__dirname, 'public'), { maxAge: isProd ? '1d' : 0 }));

/* ---------------------------------------------------------------------------
   API
--------------------------------------------------------------------------- */
app.use('/api', apiRoutes);

/* ---------------------------------------------------------------------------
   Fallbacks
--------------------------------------------------------------------------- */
app.get(['/admin', '/admin/'], (req, res) => res.redirect('/admin/login.html'));

app.use(notFound);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`\n🚀 Aura Boutique server running on port ${PORT}`);
  console.log(`   Website:   http://localhost:${PORT}`);
  console.log(`   Admin:     http://localhost:${PORT}/admin/login.html\n`);
});

module.exports = app;
