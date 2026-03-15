/**
 * error-lens SDK
 * Lightweight error capture SDK for browser and Node.js.
 *
 * Usage (browser):
 *   <script src="error-lens-sdk.js"></script>
 *   <script>ErrorLens.init({ dsn: 'http://localhost:3001/ingest/YOUR_PROJECT_ID' });</script>
 *
 * Usage (Node.js):
 *   const ErrorLens = require('./error-lens-sdk');
 *   ErrorLens.init({ dsn: 'http://localhost:3001/ingest/YOUR_PROJECT_ID' });
 */

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.ErrorLens = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  let _dsn     = null;
  let _options = {};

  function send(payload) {
    if (!_dsn) return;
    const data = JSON.stringify(payload);

    // Browser
    if (typeof fetch !== 'undefined') {
      fetch(_dsn, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: data,
        keepalive: true,
      }).catch(() => {/* silent */});
      return;
    }

    // Node.js
    try {
      const url    = new URL(_dsn);
      const mod    = url.protocol === 'https:' ? require('https') : require('http');
      const opts   = {
        hostname: url.hostname,
        port:     url.port || (url.protocol === 'https:' ? 443 : 80),
        path:     url.pathname,
        method:   'POST',
        headers:  { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) },
      };
      const req = mod.request(opts);
      req.on('error', () => {/* silent */});
      req.write(data);
      req.end();
    } catch { /* silent */ }
  }

  function captureError(err, extra = {}) {
    if (!err) return;
    send({
      type:    err.name  || 'Error',
      message: err.message || String(err),
      stack:   err.stack || null,
      level:   extra.level || 'error',
      url:     typeof window !== 'undefined' ? window.location.href : extra.url,
      context: {
        ...extra,
        timestamp: new Date().toISOString(),
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'node',
      },
    });
  }

  function captureMessage(message, level = 'info', extra = {}) {
    send({
      type:    'Message',
      message,
      level,
      url:     typeof window !== 'undefined' ? window.location.href : extra.url,
      context: { ...extra, timestamp: new Date().toISOString() },
    });
  }

  function init(options = {}) {
    _dsn     = options.dsn;
    _options = options;

    if (!_dsn) {
      console.warn('[ErrorLens] No DSN provided. Errors will not be captured.');
      return;
    }

    // Browser: catch unhandled errors
    if (typeof window !== 'undefined') {
      window.addEventListener('error', (event) => {
        captureError(event.error || new Error(event.message), {
          filename: event.filename,
          lineno:   event.lineno,
          colno:    event.colno,
        });
      });

      window.addEventListener('unhandledrejection', (event) => {
        const err = event.reason instanceof Error
          ? event.reason
          : new Error(String(event.reason));
        captureError(err, { type: 'UnhandledPromiseRejection' });
      });
    }

    // Node.js: catch unhandled errors
    if (typeof process !== 'undefined') {
      process.on('uncaughtException', (err) => {
        captureError(err, { level: 'fatal' });
        // Give time for the request to send
        setTimeout(() => process.exit(1), 500);
      });

      process.on('unhandledRejection', (reason) => {
        const err = reason instanceof Error ? reason : new Error(String(reason));
        captureError(err, { level: 'error', type: 'UnhandledRejection' });
      });
    }

    if (options.debug) {
      console.log(`[ErrorLens] Initialized. DSN: ${_dsn}`);
    }
  }

  return { init, captureError, captureMessage };
}));
