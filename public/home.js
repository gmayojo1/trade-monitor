// Fetch call 1 and 2 on the Home page, both go through our own backend
function loadHome() {
  fetch("/api/market")
    .then((res) => res.json())
    .then((data) => {
      if (data.price) {
        document.getElementById("price").innerHTML = "$" + data.price.toLocaleString();
      } else {
        document.getElementById("price").innerHTML = "Unavailable";
      }
    });

  fetch("/api/trades")
    .then((res) => res.json())
    .then((trades) => {
      if (!Array.isArray(trades)) {
        document.getElementById("trade-count").innerHTML = "0";
        document.getElementById("win-rate").innerHTML = "No data";
        return;
      }

      let wins = 0;
      let reentries = 0;
      for (let i = 0; i < trades.length; i++) {
        if (trades[i].pnl_percent > 0) {
          wins++;
        }
        if (trades[i].reentry_flag) {
          reentries++;
        }
      }

      document.getElementById("trade-count").innerHTML = trades.length;

      if (trades.length == 0) {
        document.getElementById("win-rate").innerHTML = "No trades yet";
      } else {
        document.getElementById("win-rate").innerHTML = Math.round((wins / trades.length) * 100) + "%";
      }

      if (reentries > 0) {
        document.getElementById("flag-box").innerHTML =
          '<div class="flag">Behavioral flag: the bot re-entered a trade within 10 minutes of a loss ' +
          reentries + " time(s).</div>";
      }
    });
}

loadHome();
