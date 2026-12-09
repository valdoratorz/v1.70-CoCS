const { table } = require('./catalog')

const characters = []
let group
let previous
for (const row of table('characters')) {
  if (row.Name) {
    group = { name: row.Name, levels: [] }
    characters.push(group)
    previous = {}
  }
  if (!group) continue
  const level = { ...previous }
  for (const [key, value] of Object.entries(row)) if (value !== '') level[key] = value
  group.levels.push(level)
  previous = level
}

function character(dataId, level = 0) {
  return characters[dataId - 4000000]?.levels[level]
}

module.exports = { characters, character }
