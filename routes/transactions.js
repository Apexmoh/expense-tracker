/**
 * routes/transactions.js
 *
 * All CRUD route handlers for the /api/transactions resource.
 *
 * Persistence is handled by reading from and writing to
 * data/transactions.json (flat-file JSON database).
 *
 * Routes:
 *   GET    /api/transactions          — list all transactions
 *   GET    /api/transactions/:id      — get a single transaction by id
 *   POST   /api/transactions          — create a new transaction
 *   PUT    /api/transactions/:id      — replace a transaction by id
 *   DELETE /api/transactions/:id      — delete a transaction by id
 *   GET    /api/transactions/summary  — aggregated income / expense / balance
 */

const express = require('express');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const { validateTransaction, validateId } = require('../middleware/validate');

const router = express.Router();

// Path to the flat-file JSON database
const DB_PATH = path.join(__dirname, '..', 'data', 'transactions.json');

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Reads and parses the JSON database from disk.
 * @returns {Array} Array of transaction objects.
 */
const readDB = () => {
  const raw = fs.readFileSync(DB_PATH, 'utf-8');
  return JSON.parse(raw);
};

/**
 * Serialises data back to the JSON database file.
 * @param {Array} data - Array of transaction objects to persist.
 */
const writeDB = (data) => {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
};

// ─── Routes ──────────────────────────────────────────────────────────────────

/**
 * GET /api/transactions/summary
 *
 * Returns aggregated totals.  Must be registered BEFORE /:id so that
 * Express matches "summary" as a literal path segment, not an id.
 */
router.get('/summary', (req, res, next) => {
  try {
    const transactions = readDB();

    const summary = transactions.reduce(
      (acc, t) => {
        if (t.type === 'income') {
          acc.totalIncome += t.amount;
        } else {
          acc.totalExpense += t.amount;
        }
        return acc;
      },
      { totalIncome: 0, totalExpense: 0 }
    );

    summary.balance = summary.totalIncome - summary.totalExpense;
    summary.transactionCount = transactions.length;

    res.json({ success: true, data: summary });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/transactions
 *
 * Returns all transactions, optionally filtered by ?type=income|expense.
 */
router.get('/', (req, res, next) => {
  try {
    let transactions = readDB();

    const { type } = req.query;
    if (type) {
      if (!['income', 'expense'].includes(type)) {
        const err = new Error('"type" query param must be "income" or "expense".');
        err.status = 400;
        return next(err);
      }
      transactions = transactions.filter((t) => t.type === type);
    }

    res.json({ success: true, count: transactions.length, data: transactions });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/transactions/:id
 *
 * Returns a single transaction matching the given UUID.
 */
router.get('/:id', validateId, (req, res, next) => {
  try {
    const transactions = readDB();
    const transaction = transactions.find((t) => t.id === req.params.id);

    if (!transaction) {
      const err = new Error(`Transaction with id "${req.params.id}" not found.`);
      err.status = 404;
      return next(err);
    }

    res.json({ success: true, data: transaction });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/transactions
 *
 * Creates a new transaction.
 * Body: { description: string, amount: number, type: 'income' | 'expense' }
 */
router.post('/', validateTransaction, (req, res, next) => {
  try {
    const transactions = readDB();

    const newTransaction = {
      id: uuidv4(),
      description: req.validatedBody.description,
      amount: req.validatedBody.amount,
      type: req.validatedBody.type,
      createdAt: new Date().toISOString(),
    };

    transactions.push(newTransaction);
    writeDB(transactions);

    res.status(201).json({ success: true, data: newTransaction });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/transactions/:id
 *
 * Replaces the description, amount, and type of an existing transaction.
 * Body: { description: string, amount: number, type: 'income' | 'expense' }
 */
router.put('/:id', validateId, validateTransaction, (req, res, next) => {
  try {
    const transactions = readDB();
    const index = transactions.findIndex((t) => t.id === req.params.id);

    if (index === -1) {
      const err = new Error(`Transaction with id "${req.params.id}" not found.`);
      err.status = 404;
      return next(err);
    }

    const updated = {
      ...transactions[index],
      description: req.validatedBody.description,
      amount: req.validatedBody.amount,
      type: req.validatedBody.type,
      updatedAt: new Date().toISOString(),
    };

    transactions[index] = updated;
    writeDB(transactions);

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/transactions/:id
 *
 * Removes a transaction by id and returns the deleted record.
 */
router.delete('/:id', validateId, (req, res, next) => {
  try {
    const transactions = readDB();
    const index = transactions.findIndex((t) => t.id === req.params.id);

    if (index === -1) {
      const err = new Error(`Transaction with id "${req.params.id}" not found.`);
      err.status = 404;
      return next(err);
    }

    const [deleted] = transactions.splice(index, 1);
    writeDB(transactions);

    res.json({ success: true, data: deleted });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
