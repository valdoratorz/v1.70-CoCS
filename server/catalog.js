'use strict'
const fs = require('node:fs'),
  path = require('node:path')
function split(line) {
  const values = []
  let value = '',
    quoted = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (c === '"') {
      if (quoted && line[i + 1] === '"') {
        value += '"'
        i++
      } else quoted = !quoted
    } else if (c === ',' && !quoted) {
      values.push(value)
      value = ''
    } else value += c
  }
  values.push(value)
  return values
}
function table(name) {
  const rows = fs
    .readFileSync(path.join(__dirname, '../assets/csv', name + '.csv'), 'utf8')
    .trim()
    .split(/\r?\n/)
    .map(split)
  return rows.slice(2).map((row) => Object.fromEntries(rows[0].map((k, i) => [k, row[i] || ''])))
}
const buildings = []
for (const row of table('buildings')) {
  if (row.Name) buildings.push({ id: 1000000 + buildings.length, name: row.Name, levels: [] })
  const group = buildings.at(-1)
  if (!group) continue
  const base = group.levels[0] || row
  const merged = { ...base }
  for (const [k, v] of Object.entries(row)) if (v !== '') merged[k] = v
  merged.seconds =
    Number(merged.BuildTimeD || 0) * 86400 +
    Number(merged.BuildTimeH || 0) * 3600 +
    Number(merged.BuildTimeM || 0) * 60
  group.levels.push(merged)
}
const townHallLevels = []
let previous = {}
for (const row of table('townhall_levels')) {
  const merged = { ...previous }
  for (const [key, value] of Object.entries(row)) if (value !== '') merged[key] = value
  townHallLevels.push(merged)
  previous = merged
}
const missions = table('missions').filter((row) => row.Name)
const globals = Object.fromEntries(
  table('globals').map((row) => [row.Name, Number(row.NumberValue)])
)
module.exports = {
  buildings,
  building: (id) => buildings[id - 1000000],
  table,
  townHallLevels,
  missions,
  globals
}
