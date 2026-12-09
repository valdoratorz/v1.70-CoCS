const fs = require('node:fs')
const path = require('node:path')
const { table } = require('./catalog')
const rows = []
for (const row of table('npcs')) {
  if (row.Name) rows.push({ ...row, dependencies: [] })
  if (row.MapDependencies && rows.length) rows.at(-1).dependencies.push(row.MapDependencies)
}
const maps = new Map()

function findNpc(dataId) {
  if (!Number.isInteger(dataId) || Math.floor(dataId / 1000000) !== 17) {
    throw new Error('Invalid NPC data ID')
  }
  const row = rows[dataId % 1000000]
  if (!row || !/^level\/[a-zA-Z0-9_-]+\.json$/.test(row.LevelFile)) {
    throw new Error('Unknown NPC village')
  }
  if (!maps.has(dataId)) {
    const file = path.join(__dirname, '../assets', row.LevelFile)
    const village = JSON.parse(fs.readFileSync(file, 'utf8'))
    if (!Array.isArray(village.buildings)) throw new Error('NPC map has no buildings')
    maps.set(dataId, JSON.stringify(village))
  }
  return {
    dataId,
    name: row.Name,
    gold: Number(row.Gold),
    elixir: Number(row.Elixir),
    villageJson: maps.get(dataId)
  }
}

function npcStarEntries(account) {
  const stars = new Map()
  for (const [index, missionId] of [21000002, 21000009].entries()) {
    if (account.completedMissions?.includes(missionId)) stars.set(17000000 + index, 1)
  }
  for (const [key, value] of Object.entries(account.npcStars || {})) {
    const dataId = Number(key)
    if (Number.isInteger(dataId) && rows[dataId - 17000000] &&
        Number.isInteger(value) && value >= 1 && value <= 3) {
      stars.set(dataId, value)
    }
  }
  return stars
}

function canAttackNpc(account, dataId) {
  // The tutorial's mission flow controls its attacks and the first trail stage.
  if (dataId <= 17000002) return true
  const { dependencies } = rows[dataId - 17000000]
  const stars = npcStarEntries(account)
  return !dependencies.length || dependencies.some(name => {
    const previous = rows.findIndex(row => row.Name === name)
    return previous >= 0 && (stars.get(17000000 + previous) || 0) >= 2
  })
}

module.exports = { findNpc, npcStarEntries, canAttackNpc }
