/**
 * server.js — Entry point for the Expense Tracker REST API
 *
 * Boots an Express server that:
 *  - Parses incoming JSON request bodies
 *  - Mounts the /api/transactions router
 *  - Applies the global error handling middleware as the last layer
 *  - Listens on the port defined by the PORT environment variable (default 3000)
 */

'use strict';

const express = require('express');
const path = require('path');

const transactionsRouter = require('./routes/transactions');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Global Middleware ────────────────────────────────────────────────────────

// Parse incoming requests with JSON payloads
app.use(express.json());

// ─── Routes ──────────────────────────────────────────────────────────────────

app.use('/api/transactions', transactionsRouter);

// Health-check endpoint — useful for container orchestration / uptime monitors
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 handler — catches any requests that did not match a registered route
app.use((req, res, next) => {
  const err = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  err.status = 404;
  next(err);
});

// ─── Global Error Handler ─────────────────────────────────────────────────────
// Must be the LAST middleware registered (4 parameters signals Express it is an
// error handler).

app.use(errorHandler);

// ─── Start Server ─────────────────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`\n🚀  Expense Tracker API is running`);
  console.log(`   Local:   http://localhost:${PORT}`);
  console.log(`   Health:  http://localhost:${PORT}/health`);
  console.log(`   API:     http://localhost:${PORT}/api/transactions\n`);
});

module.exports = app; // exported for testing
