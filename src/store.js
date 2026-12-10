const crypto = require('node:crypto');

// Amounts are stored in cents to avoid floating point errors.
const STARTING_BALANCE = 100000;

function seed() {
  return {
    users: [
      {
        id: 'usr_1',
        name: 'Jordan Lee',
        email: 'demo@paylite.app',
        password: 'demo1234',
        balance: STARTING_BALANCE,
      },
    ],
    contacts: [
      { id: 'ct_alex', name: 'Alex Morgan', handle: '@alex' },
      { id: 'ct_priya', name: 'Priya Shah', handle: '@priya' },
      { id: 'ct_sam', name: 'Sam Carter', handle: '@sam' },
    ],
    transfers: [],
  };
}

let db = seed();

function reset() {
  db = seed();
}

function newId(prefix) {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

function toCents(dollars) {
  return Math.round(Number(dollars) * 100);
}

function toDollars(cents) {
  return cents / 100;
}

function findUser(id) {
  return db.users.find((u) => u.id === id);
}

module.exports = {
  get db() {
    return db;
  },
  reset,
  newId,
  toCents,
  toDollars,
  findUser,
};
