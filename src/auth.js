const crypto = require('node:crypto');
const store = require('./store');

// token -> userId. Kept outside the data store so a demo reset doesn't log people out.
const sessions = new Map();

function login(email, password) {
  const user = store.db.users.find(
    (u) => u.email === String(email || '').trim().toLowerCase() && u.password === password
  );
  if (!user) return null;

  const token = crypto.randomBytes(24).toString('hex');
  sessions.set(token, user.id);
  return { token, user: { id: user.id, name: user.name, email: user.email } };
}

function logout(token) {
  sessions.delete(token);
}

function requireAuth(req, res, next) {
  const header = req.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const userId = token && sessions.get(token);
  const user = userId && store.findUser(userId);

  if (!user) {
    return res.status(401).json({ error: 'Please log in.' });
  }

  req.token = token;
  req.user = user;
  next();
}

module.exports = { login, logout, requireAuth };
