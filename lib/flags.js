const TEN_MINUTES = 10 * 60 * 1000;

function isReentry(lastTrade, now) {
  if (!lastTrade) {
    return false;
  }

  let lostLastTime = Number(lastTrade.pnl_percent) < 0;
  let minutesAgo = now - new Date(lastTrade.created_at).getTime();

  return lostLastTime && minutesAgo <= TEN_MINUTES;
}

module.exports = { isReentry };
