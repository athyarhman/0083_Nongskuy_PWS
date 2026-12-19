'use strict';

/**
 * Logger request ringkas tanpa dependensi tambahan:
 *   GET /api/cafes -> 200 (12ms)
 * Berguna saat demo untuk menunjukkan setiap panggilan API yang masuk.
 */
function requestLogger(req, res, next) {
  const startedAt = Date.now();
  res.on('finish', () => {
    if (process.env.NODE_ENV === 'test') return;
    const duration = Date.now() - startedAt;
    console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${duration}ms)`);
  });
  next();
}

module.exports = { requestLogger };
