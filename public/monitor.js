let priceChart = null;
let resultChart = null;
let swiper = null;
let candles = [];

const reasons = [
  "Price momentum is up over the last hour",
  "Price dipped below the recent average",
  "Volume spike suggests a breakout",
  "Pullback looks like a buying chance",
  "Trend reversal signal detected",
];

// Fetch call 1 (external data through our backend) market prices
function loadMarket() {
  return fetch("/api/market")
    .then((res) => res.json())
    .then((data) => {
      candles = data.candles || [];
      drawPriceChart();
    });
}

// Fetch call 2 (database read through our backend) all trades
function loadTrades() {
  return fetch("/api/trades")
    .then((res) => res.json())
    .then((trades) => {
      if (!Array.isArray(trades)) {
        document.getElementById("status").innerHTML =
          " Could not load trades from the database";
        return;
      }
      showStats(trades);
      showLog(trades);
      showCarousel(trades);
    });
}

// Fetch call 3 (database write through our backend) save a simulated bot trade
function runBotTrade() {
  if (candles.length == 0) {
    document.getElementById("status").innerHTML =
      " Market data is not loaded yet";
    return;
  }

  // The bot picks a random real hourly candle and trades its open to close move
  let candle = candles[Math.floor(Math.random() * candles.length)];
  let side = Math.random() < 0.5 ? "buy" : "sell";
  let reason = reasons[Math.floor(Math.random() * reasons.length)];

  document.getElementById("run-btn").disabled = true;
  document.getElementById("status").innerHTML = " Saving trade...";

  fetch("/api/trades", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ticker: "BTC-USD",
      side: side,
      entry_price: candle.open,
      exit_price: candle.close,
      size: 0.01,
      reasoning: reason,
    }),
  })
    .then((res) => res.json())
    .then((saved) => {
      document.getElementById("run-btn").disabled = false;
      if (saved.error) {
        document.getElementById("status").innerHTML = " Error: " + saved.error;
        return;
      }
      document.getElementById("status").innerHTML = " Trade saved";
      loadTrades();
    });
}

function showStats(trades) {
  let wins = 0;
  let total = 0;
  let reentries = 0;

  for (let i = 0; i < trades.length; i++) {
    total += Number(trades[i].pnl_percent);
    if (trades[i].pnl_percent > 0) {
      wins++;
    }
    if (trades[i].reentry_flag) {
      reentries++;
    }
  }

  document.getElementById("stat-trades").innerHTML = trades.length;
  document.getElementById("stat-reentry").innerHTML = reentries;

  if (trades.length > 0) {
    document.getElementById("stat-win").innerHTML =
      Math.round((wins / trades.length) * 100) + "%";
    document.getElementById("stat-avg").innerHTML =
      (total / trades.length).toFixed(2) + "%";
  } else {
    document.getElementById("stat-win").innerHTML = "0%";
    document.getElementById("stat-avg").innerHTML = "0%";
  }

  if (reentries > 0) {
    document.getElementById("flag-box").innerHTML =
      '<div class="flag">Behavioral flag: the bot re-entered a trade within 10 minutes of a loss ' +
      reentries +
      " time(s). Check the trade log below.</div>";
  } else {
    document.getElementById("flag-box").innerHTML = "";
  }

  drawResultChart(wins, trades.length - wins);
}

function showLog(trades) {
  let log = document.getElementById("log");
  log.innerHTML = "";

  for (let i = 0; i < trades.length; i++) {
    let t = trades[i];
    let colorClass = t.pnl_percent >= 0 ? "up" : "down";
    let flag = t.reentry_flag ? "Re-entry after loss" : "";
    log.innerHTML +=
      "<tr>" +
      "<td>" +
      new Date(t.created_at).toLocaleString() +
      "</td>" +
      "<td>" +
      t.side +
      "</td>" +
      "<td>$" +
      Number(t.entry_price).toLocaleString() +
      "</td>" +
      "<td>$" +
      Number(t.exit_price).toLocaleString() +
      "</td>" +
      '<td class="' +
      colorClass +
      '">' +
      Number(t.pnl_percent).toFixed(2) +
      "%</td>" +
      "<td>" +
      flag +
      "</td>" +
      "</tr>";
  }
}

function showCarousel(trades) {
  let slides = document.getElementById("slides");
  slides.innerHTML = "";

  let recent = trades.slice(0, 6);
  if (recent.length == 0) {
    slides.innerHTML =
      '<div class="swiper-slide">No trades yet. Click Run Bot Trade to create one.</div>';
  }

  for (let i = 0; i < recent.length; i++) {
    let t = recent[i];
    let colorClass = t.pnl_percent >= 0 ? "up" : "down";
    slides.innerHTML +=
      '<div class="swiper-slide">' +
      "<strong>" +
      t.side.toUpperCase() +
      " " +
      t.ticker +
      "</strong>" +
      '<div class="value ' +
      colorClass +
      '">' +
      Number(t.pnl_percent).toFixed(2) +
      "%</div>" +
      "<p>" +
      t.reasoning +
      "</p>" +
      (t.reentry_flag ? '<div class="flag">Re-entry after a loss</div>' : "") +
      "</div>";
  }

  if (swiper) {
    swiper.destroy(true, true);
  }
  swiper = new Swiper(".swiper", {
    slidesPerView: 1,
    spaceBetween: 14,
    breakpoints: { 700: { slidesPerView: 2 }, 1000: { slidesPerView: 3 } },
    navigation: {
      nextEl: ".swiper-button-next",
      prevEl: ".swiper-button-prev",
    },
    pagination: { el: ".swiper-pagination", clickable: true },
  });
}

function drawPriceChart() {
  let labels = [];
  let prices = [];
  for (let i = 0; i < candles.length; i++) {
    labels.push(
      new Date(candles[i].time).toLocaleTimeString([], { hour: "numeric" }),
    );
    prices.push(candles[i].close);
  }

  if (priceChart) {
    priceChart.destroy();
  }
  priceChart = new Chart(document.getElementById("price-chart"), {
    type: "line",
    data: {
      labels: labels,
      datasets: [
        {
          label: "BTC USD close",
          data: prices,
          borderColor: "#58a6ff",
          pointRadius: 0,
          tension: 0.2,
        },
      ],
    },
    options: {
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
    },
  });
}

function drawResultChart(wins, losses) {
  if (resultChart) {
    resultChart.destroy();
  }
  resultChart = new Chart(document.getElementById("result-chart"), {
    type: "doughnut",
    data: {
      labels: ["Wins", "Losses"],
      datasets: [
        {
          data: [wins, losses],
          backgroundColor: ["#3fb950", "#f85149"],
          borderWidth: 0,
        },
      ],
    },
    options: { maintainAspectRatio: false },
  });
}

loadMarket();
loadTrades();
