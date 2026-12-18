require("dotenv").config();
const express = require("express");
const path = require("path");
const { createClient } = require("@supabase/supabase-js");
const { isReentry } = require("./lib/flags");

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Connect to Supabase
const supabase = createClient(
  process.env.SUPABASE_URL || "http://localhost",
  process.env.SUPABASE_KEY || "missing",
);

// 1. GET /api/trades reads every logged bot trade from the database
app.get("/api/trades", async (req, res) => {
  const { data, error } = await supabase
    .from("trades")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    return res.status(500).json({ error: error.message });
  }
  res.json(data);
});

// 2. POST /api/trades writes one new bot trade to the database
app.post("/api/trades", async (req, res) => {
  const { ticker, side, entry_price, exit_price, size, reasoning } = req.body;

  if (!ticker || !side || !entry_price || !exit_price || !size) {
    return res
      .status(400)
      .json({
        error: "ticker, side, entry_price, exit_price and size are required",
      });
  }

  let pnl = ((exit_price - entry_price) / entry_price) * 100;
  if (side == "sell") {
    pnl = -pnl;
  }

  // View most recent trades to see if this one is a re-entry after a loss
  const last = await supabase
    .from("trades")
    .select("pnl_percent, created_at")
    .order("created_at", { ascending: false })
    .limit(1);

  const reentry = isReentry(last.data ? last.data[0] : null, Date.now());

  const { data, error } = await supabase
    .from("trades")
    .insert({
      ticker: ticker,
      side: side,
      entry_price: entry_price,
      exit_price: exit_price,
      size: size,
      pnl_percent: Number(pnl.toFixed(4)),
      reasoning: reasoning || "",
      reentry_flag: reentry,
    })
    .select();

  if (error) {
    return res.status(500).json({ error: error.message });
  }
  res.status(201).json(data[0]);
});

// 3. GET /api/market gets live BTC price and hourly candles from Coinbase (external API, no key)
app.get("/api/market", async (req, res) => {
  try {
    const tickerResponse = await fetch(
      "https://api.exchange.coinbase.com/products/BTC-USD/ticker",
    );
    const candleResponse = await fetch(
      "https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=3600",
    );

    const ticker = await tickerResponse.json();
    const candles = await candleResponse.json();

    // Coinbase sends [time, low, high, open, close, volume], newest first
    const cleaned = candles
      .slice(0, 48)
      .reverse()
      .map((c) => {
        return {
          time: c[0] * 1000,
          low: c[1],
          high: c[2],
          open: c[3],
          close: c[4],
          volume: c[5],
        };
      });

    res.json({ price: Number(ticker.price), candles: cleaned });
  } catch (err) {
    res.status(502).json({ error: "Could not reach Coinbase" });
  }
});

const port = process.env.PORT || 3000;
if (require.main === module) {
  app.listen(port, () => {
    console.log("Trade Monitor running at http://localhost:" + port);
  });
}

module.exports = app;
