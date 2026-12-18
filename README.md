# Trade Monitor

## Description

Trade Monitor is a web dashboard for a fictional finance technology company that trains AI day trading models. The company only sees profit and loss so it cannot tell why some models lose money. Trade Monitor logs every trade. It's a simulated trading bot made against real Bitcoin price moves from Coinbase and saves them in a Supabase database. Then it shows the results in charts, a trade log, and a recent trades carousel. It flags behavior patterns such as the bot jumping back into a trade within 10 minutes of a loss. The audience is the company's machine learning engineers and quantitative analysts.

Live site: https://trade-monitor-alpha.vercel.app/monitor.html 

## Target browsers

Trade Monitor targets the current versions of desktop browsers: Google Chrome, Mozilla Firefox, Apple Safari and Microsoft Edge. It is built with standard CSS (flexbox, grid, CSS variables) so it looks the same across them. Phones and tablets (iOS Safari and Android Chrome) load the site and the layout stacks to one column, but they are not the main target.

## Developer Manual

The full Developer Manual is below and is also saved as [docs/developer-manual.md](docs/developer-manual.md).

---

# Developer Manual

This manual is for future developers taking over Trade Monitor. It assumes you know general web development terms (Node.js, REST, environment variables) but nothing about how this system is built.

## How the system fits together

- **Front end:** plain HTML, CSS and JavaScript in the `public/` folder. It uses two libraries, Chart.js (charts) and Swiper (trade carousel).
- **Back end:** a Node.js and Express server in `index.js`. The front end never calls outside services directly. Every fetch goes to our own `/api/...` endpoints.
- **Database:** a Supabase (Postgres) table named `trades`.
- **External data:** the Coinbase Exchange public market data API (no key needed).
- **Hosting:** Vercel, configured by `vercel.json`.

## 1. Install the application and its dependencies

1. Install Node.js 18 or newer (the server uses the built in `fetch`).
2. Clone the repository and install packages:
   ```
   git clone <your repository url>
   cd trade-monitor
   npm install
   ```
3. Create a free Supabase project at supabase.com.
4. Open the Supabase SQL Editor, paste the contents of `docs/supabase.sql`, and run it. This creates the `trades` table.
5. Copy `.env.example` to a new file named `.env` and fill in the two values from Supabase (Project Settings, then API):
   ```
   SUPABASE_URL=https://your-project-id.supabase.co
   SUPABASE_KEY=your-anon-or-publishable-key
   ```

## 2. Run the application on a server

Locally:

```
npm start
```

Then open http://localhost:3000.

On Vercel:

1. Push the repository to GitHub (public).
2. In Vercel, choose Add New Project and import the repository.
3. Under Environment Variables, add `SUPABASE_URL` and `SUPABASE_KEY` with the same values as your `.env`.
4. Click Deploy. Vercel reads `vercel.json`, runs `index.js` as the server, and includes the `public/` folder.

## 3. Run the tests

```
npm test
```

This runs the unit tests in the `test/` folder using Node's built in test runner. They cover the re-entry detection logic in `lib/flags.js` (a trade placed within 10 minutes of a losing trade is flagged).

Manual test checklist after any change:

- Home page shows a live BTC price, trade count and win rate.
- Monitor page: click Run Bot Trade and confirm the trade appears in the log and the stats change.
- Click Run Bot Trade several times quickly and confirm a "Re-entry after loss" flag appears after a losing trade.
- Refresh the page and confirm the trades are still there (they come from Supabase).

## 4. Server API

| Method | Endpoint      | What it does                                                                                           |
| ------ | ------------- | ------------------------------------------------------------------------------------------------------ |
| GET    | `/api/trades` | Reads the 200 most recent trades from the Supabase `trades` table, newest first. Returns a JSON array. |
| POST   | `/api/trades` | Writes one trade to the database.                                                                      |
| GET    | `/api/market` | Calls the Coinbase API and returns the live BTC USD price and the last 48 hourly candles.              |

### GET /api/trades

Response `200`:

```json
[
  {
    "id": 12,
    "created_at": "2026-12-12T18:30:00Z",
    "ticker": "BTC-USD",
    "side": "buy",
    "entry_price": 73500.1,
    "exit_price": 73650.4,
    "size": 0.01,
    "pnl_percent": 0.2045,
    "reasoning": "Price momentum is up over the last hour",
    "reentry_flag": false
  }
]
```

Response `500` with `{ "error": "..." }` if the database call fails.

### POST /api/trades

Request body (JSON):

```json
{
  "ticker": "BTC-USD",
  "side": "buy",
  "entry_price": 73500.1,
  "exit_price": 73650.4,
  "size": 0.01,
  "reasoning": "optional text"
}
```

- `side` is `buy` or `sell`. For a sell, the result is reversed (a falling price is a win).
- The server calculates `pnl_percent` and sets `reentry_flag` by checking whether the previous trade lost money within the last 10 minutes.
- Response `201` returns the saved row. Response `400` if a required field is missing. Response `500` on a database error.

### GET /api/market

Response `200`:

```json
{
  "price": 73642.77,
  "candles": [
    {
      "time": 1794348000000,
      "low": 73525.94,
      "high": 73893.38,
      "open": 73767.37,
      "close": 73626.7,
      "volume": 173.9
    }
  ]
}
```

Response `502` with `{ "error": "Could not reach Coinbase" }` if Coinbase cannot be reached.

## 5. Known bugs and expectations

- The bot is simulated. Trades use real hourly Coinbase price moves, but no real money or real trading bot is involved.
- Anyone with the site URL can add trades, because the database policies allow public reads and inserts. There is no login.
- The Coinbase public API can rate limit or fail. When it does, the price shows as Unavailable and the Run Bot Trade button waits for market data.
- The trade log shows the 200 most recent trades only.
- The look is designed for desktop browsers. Phones work but are not tuned.
- There are only unit tests for the flag logic, not for the endpoints.

## 6. Road map for future development

- Add user login (Supabase Auth) and tighten the database policies.
- Add more behavioral flags: trade frequency spikes, overtrading one ticker, and win rate by hour of day.
- Support more trading pairs and convert results to other currencies with the Frankfurter exchange rate API.
- Connect a real strategy or a paper trading account instead of random simulated trades.
- Add endpoint tests and a continuous integration check.
