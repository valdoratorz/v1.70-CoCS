const { globals } = require('./catalog')

// Exact1.70 speed-up curve: native0x8345c uses integer interpolation.
function gemCost(seconds) {
  seconds = Math.ceil(seconds)
  if (!Number.isFinite(seconds) || seconds < 0) throw new Error('Invalid remaining time')
  if (seconds === 0) return 0
  const minute = globals.SPEED_UP_DIAMOND_COST_1_MIN
  const hour = globals.SPEED_UP_DIAMOND_COST_1_HOUR
  const day = globals.SPEED_UP_DIAMOND_COST_24_HOURS
  const week = globals.SPEED_UP_DIAMOND_COST_1_WEEK
  if (seconds < 60) return minute
  if (seconds < 3600) return minute + Math.trunc(((seconds - 60) * (hour - minute)) / 3540)
  if (seconds < 86400) return hour + Math.trunc(((seconds - 3600) * (day - hour)) / 82800)
  return day + Math.trunc(((seconds - 86400) * (week - day)) / 518400)
}

module.exports = gemCost
