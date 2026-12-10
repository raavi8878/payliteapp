# PayLite

A small money transfer web app. Log in, pick a contact, send money, and see your recent transfers.

Built with Node.js and Express. Data is kept in memory, so it starts fresh every time the server restarts.

## Run it

Requires Node.js 18 or later.

```bash
npm install
npm start
```

Open http://localhost:3000

**Demo account:** `demo@paylite.app` / `demo1234` (starting balance $1,000)

To restore the starting balance and clear the history, click **Reset demo data** at the bottom of the page, or call `POST /api/demo/reset`.

## Tests

```bash
npm test
```

## API

All endpoints except login, health and demo reset need an `Authorization: Bearer <token>` header. The token comes from the login response.

| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/api/login` | `{ email, password }` | `{ token, user }` |
| POST | `/api/logout` | | 204 |
| GET | `/api/me` | | `{ id, name, email, balance }` |
| GET | `/api/contacts` | | List of contacts |
| GET | `/api/transfers` | | Your transfers, newest first |
| POST | `/api/transfers` | `{ transferId, recipientId, amount, note? }` | `{ transfer, balance }` |
| POST | `/api/demo/reset` | | Restores the demo data |
| GET | `/api/health` | | `{ status: "ok" }` |

Amounts are in dollars (e.g. `100` or `12.50`).

## Settings

| Variable | Default | What it does |
|---|---|---|
| `PORT` | `3000` | Port the server listens on |
| `BANK_DELAY_MS` | `700` | Simulated time the partner bank takes to settle a transfer |

## Project layout

```
server.js            Starts the server
src/app.js           Express app and routes
src/auth.js          Login and sessions
src/store.js         In-memory data
src/bank.js          Simulated bank settlement
src/routes/          Transfer routes
public/              Web front end
test/                API tests
```
