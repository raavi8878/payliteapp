const path = require('node:path');
const express = require('express');

const store = require('./store');
const { login, logout, requireAuth } = require('./auth');
const transfersRouter = require('./routes/transfers');

function createApp() {
  const app = express();

  app.use(express.json());
  app.use(express.static(path.join(__dirname, '..', 'public')));

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/login', (req, res) => {
    const { email, password } = req.body || {};
    const result = login(email, password);
    if (!result) {
      return res.status(401).json({ error: 'Incorrect email or password.' });
    }
    res.json(result);
  });

  app.post('/api/logout', requireAuth, (req, res) => {
    logout(req.token);
    res.status(204).end();
  });

  app.get('/api/me', requireAuth, (req, res) => {
    const { id, name, email } = req.user;
    res.json({ id, name, email, balance: store.toDollars(req.user.balance) });
  });

  app.get('/api/contacts', requireAuth, (req, res) => {
    res.json(store.db.contacts);
  });

  app.use('/api/transfers', requireAuth, transfersRouter);

  // Restores the demo account to its starting state.
  app.post('/api/demo/reset', (req, res) => {
    store.reset();
    res.json({ status: 'reset' });
  });

  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'Not found.' });
  });

  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  });

  return app;
}

module.exports = { createApp };
