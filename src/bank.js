// Simulates the call to the partner bank that settles a transfer.
// Real settlement takes a moment, so the delay is kept in the demo.

const DEFAULT_DELAY_MS = 700;

function delay() {
  const value = Number(process.env.BANK_DELAY_MS);
  return Number.isFinite(value) && value >= 0 ? value : DEFAULT_DELAY_MS;
}

function settle({ amount, recipientId }) {
  return new Promise((resolve) => {
    setTimeout(() => {
      const reference = `PL-${Date.now().toString(36).toUpperCase()}`;
      resolve({ reference, amount, recipientId });
    }, delay());
  });
}

module.exports = { settle };
