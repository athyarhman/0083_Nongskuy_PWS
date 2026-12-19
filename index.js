'use strict';

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');

const appConfig = require('./config/app');
const apiRoutes = require('./routes');
const openapiSpec = require('./docs/openapi');
const { requestLogger } = require('./middleware/requestLogger.middleware');
const { notFoundHandler, errorHandler } = require('./middleware/error.middleware');
const { uploadDir, useCloudStorage } = require('./middleware/upload.middleware');
const { ok } = require('./utils/response');

const app = express();

app.disable('x-powered-by');
// Di Vercel aplikasi berada di balik reverse proxy; trust proxy membuat
// req.protocol mengikuti x-forwarded-proto (https) saat membentuk URL berkas.
app.set('trust proxy', 1);

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);

// Berkas hasil upload lokal dapat diakses langsung lewat URL /uploads/<nama>.
// Pada driver supabase berkas berada di cloud storage sehingga rute ini tidak dipakai.
if (!useCloudStorage) {
  app.use('/uploads', express.static(uploadDir));
}

// Dokumentasi API interaktif (Swagger UI) dan spesifikasi OpenAPI mentah.
app.get('/api-docs.json', (req, res) => res.json(openapiSpec));
app.use(
  '/api-docs',
  swaggerUi.serve,
  swaggerUi.setup(openapiSpec, {
    customSiteTitle: 'Nongskuy API Docs',
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
      docExpansion: 'none',
      filter: true,
      tagsSorter: 'alpha',
    },
  }),
);

// Halaman informasi singkat di akar domain.
app.get('/', (req, res) =>
  ok(
    res,
    {
      name: 'Nongskuy REST API',
      version: '1.0.0',
      documentation: '/api-docs',
      health: '/api/health',
    },
    'Nongskuy REST API berjalan',
  ),
);

app.use('/api', apiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

/**
 * Saat dijalankan langsung (`npm start` / `node index.js`) server mendengarkan
 * port. Saat di-import (Vercel serverless / pengujian) cukup `app` yang diekspor.
 */
if (require.main === module) {
  const server = app.listen(appConfig.port, '0.0.0.0', () => {
    console.log('====================================================');
    console.log('  Nongskuy REST API');
    console.log(`  Mode      : ${appConfig.nodeEnv}`);
    console.log(`  Port      : ${appConfig.port}`);
    console.log(`  Lokal     : http://localhost:${appConfig.port}/api`);
    console.log(`  Swagger   : http://localhost:${appConfig.port}/api-docs`);
    console.log(`  Penyimpanan: ${appConfig.storage.driver}`);
    console.log('====================================================');
  });

  const shutdown = (signal) => {
    console.log(`\n[server] menerima ${signal}, menutup server...`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 5000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

module.exports = app;
