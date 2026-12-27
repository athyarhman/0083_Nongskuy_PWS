'use strict';

require('dotenv').config();

const express = require('express');
const cors = require('cors');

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

// Dokumentasi API interaktif (Swagger UI via CDN agar berjalan stabil di Vercel)
// dan spesifikasi OpenAPI mentah.
const SWAGGER_UI_CDN = 'https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.36.0';
const swaggerDocsHtml = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Nongskuy API Docs</title>
  <link rel="stylesheet" href="${SWAGGER_UI_CDN}/swagger-ui.css" />
  <link rel="icon" type="image/png" href="${SWAGGER_UI_CDN}/favicon-32x32.png" sizes="32x32" />
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="${SWAGGER_UI_CDN}/swagger-ui-bundle.js"></script>
  <script src="${SWAGGER_UI_CDN}/swagger-ui-standalone-preset.js"></script>
  <script>
    window.onload = function () {
      SwaggerUIBundle({
        url: '/api-docs.json',
        dom_id: '#swagger-ui',
        presets: [SwaggerUIBundle.presets.apis, SwaggerUIStandalonePreset],
        layout: 'StandaloneLayout',
        persistAuthorization: true,
        displayRequestDuration: true,
        docExpansion: 'none',
        filter: true,
        tagsSorter: 'alpha',
      });
    };
  </script>
</body>
</html>`;

app.get('/api-docs.json', (req, res) => res.json(openapiSpec));
app.get(['/api-docs', '/api-docs/'], (req, res) => res.type('html').send(swaggerDocsHtml));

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
