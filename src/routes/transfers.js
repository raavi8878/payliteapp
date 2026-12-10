const express = require('express');
const store = require('../store');
const bank = require('../bank');

const router = express.Router();

function format(transfer) {
  return {
    id: transfer.id,
    recipientId: transfer.recipientId,
    recipientName: transfer.recipientName,
    amount: store.toDollars(transfer.amount),
    note: transfer.note,
    reference: transfer.reference,
    status: transfer.status,
    createdAt: transfer.createdAt,
  };
}

router.get('/', (req, res) => {
  const transfers = store.db.transfers
    .filter((t) => t.userId === req.user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(format);
  res.json(transfers);
});

router.post('/', async (req, res, next) => {
  try {
    const { recipientId, amount, note } = req.body || {};
    const cents = store.toCents(amount);

    if (!Number.isFinite(cents) || cents <= 0) {
      return res.status(400).json({ error: 'Enter an amount greater than $0.' });
    }

    const contact = store.db.contacts.find((c) => c.id === recipientId);
    if (!contact) {
      return res.status(404).json({ error: 'Recipient not found.' });
    }

    const user = req.user;
    if (cents > user.balance) {
      return res.status(400).json({ error: 'Insufficient funds.' });
    }

    const { reference } = await bank.settle({ amount: cents, recipientId: contact.id });

    user.balance -= cents;

    const transfer = {
      id: store.newId('trf'),
      userId: user.id,
      recipientId: contact.id,
      recipientName: contact.name,
      amount: cents,
      note: String(note || '').slice(0, 140),
      reference,
      status: 'completed',
      createdAt: new Date().toISOString(),
    };
    store.db.transfers.push(transfer);

    res.status(201).json({
      transfer: format(transfer),
      balance: store.toDollars(user.balance),
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
