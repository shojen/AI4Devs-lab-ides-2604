// Dev-only proxy. CRA's simple `"proxy"` field skips requests with
// `Accept: text/html` (treats them as SPA navigations), so opening an API
// URL in a new tab — e.g. the CV download link — was served index.html
// instead of being forwarded to the backend. This explicit proxy forwards
// ALL `/api/*` requests (navigations included) to the Express backend.
const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function (app) {
  app.use(
    '/api',
    createProxyMiddleware({
      target: 'http://localhost:3010',
      changeOrigin: true,
    }),
  );
};
